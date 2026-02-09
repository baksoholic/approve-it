<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Notifications\NewSubmissionCreated;
use App\Notifications\SubmissionStatusUpdated;
use App\Services\SubmissionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class SubmissionController extends Controller
{
    protected $submissionService;

    public function __construct(SubmissionService $submissionService)
    {
        $this->submissionService = $submissionService;
    }

    /**
     * Display a listing of available forms and my submissions.
     */
    public function index(Request $request)
    {
        // 1. Available Forms (Active only)
        // With 'active' scope if added, or just verify 'is_active'
        // Assuming Form model has 'is_active' boolean.
        $forms = Form::where('is_active', true)->get();

        // 2. My Submissions
        $user = auth()->user();
        $mySubmissions = Submission::with(['form', 'approvals.user'])
            ->where('user_id', $user->id)
            ->when($request->search, function ($query, $search) {
                // Escape LIKE wildcards to prevent unintended pattern matching
                $escapedSearch = str_replace(['%', '_'], ['\\%', '\\_'], $search);
                $query->where('subject', 'like', "%{$escapedSearch}%");
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        // 3. Incoming Approvals (For current user)
        // For SEQUENTIAL: only show if current_step == my order
        // For PARALLEL: show all pending approvals (all approvers can act simultaneously)
        $incomingApprovals = SubmissionApproval::where('user_id', $user->id)
            ->where('status', 'pending')
            ->whereHas('submission', function ($q) {
                $q->where('status', 'pending') // Only if submission is pending
                    ->where(function ($q2) {
                        // SEQUENTIAL: current_step must match order
                        $q2->where(function ($q3) {
                            $q3->whereHas('form', fn ($f) => $f->where('approval_type', 'sequential'))
                                ->whereColumn('current_step', 'submission_approvals.order');
                        })
                        // PARALLEL: all pending approvals are actionable
                            ->orWhereHas('form', fn ($f) => $f->where('approval_type', 'parallel'));
                    });
            })
            ->with(['submission.form', 'submission.user'])
            ->latest()
            ->paginate(10, ['*'], 'approvals_page')
            ->withQueryString();

        // 4. Approval History (For current user)
        $approvalHistory = SubmissionApproval::where('user_id', $user->id)
            ->whereIn('status', ['approved', 'rejected', 'returned']) // Processed states
            ->with(['submission.form', 'submission.user'])
            ->latest('updated_at') // Sort by when decision was made
            ->paginate(10, ['*'], 'history_page')
            ->withQueryString();

        return Inertia::render('User/Forms/Index', [
            'forms' => $forms,
            'mySubmissions' => Inertia::defer(fn () => $mySubmissions),
            'incomingApprovals' => Inertia::defer(fn () => $incomingApprovals),
            'approvalHistory' => Inertia::defer(fn () => $approvalHistory),
            'filters' => $request->only(['search', 'status', 'tab']),
        ]);
    }

    /**
     * Show the form for creating a new submission.
     */
    public function create(Form $form)
    {
        if (! $form->is_active) {
            abort(404, 'Form is not active.');
        }

        $form->load('fields');

        // Prepare Frontend-friendly structure for fields
        // e.g. merge settings into field object
        $fields = $form->fields->map(function ($field) {
            $fieldArray = $field->toArray();
            if (! empty($field->settings)) {
                return array_merge($fieldArray, $field->settings);
            }

            return $fieldArray;
        });

        // Current User (autofill)
        $user = auth()->user();

        return Inertia::render('User/Forms/Show', [
            'form' => array_merge($form->toArray(), ['fields' => $fields]),
            'user' => $user,
        ]);
    }

    /**
     * Store a newly created submission in storage.
     */
    public function store(Request $request, Form $form)
    {
        // 1. Validation via Service
        $rules = $this->submissionService->getValidationRules($form);
        $request->validate($rules);

        // 2. Create Submission via Service
        $submission = $this->submissionService->createSubmission($form, $request);

        return redirect()->route('submissions.show', $submission->id)->with('success', 'Submission created successfully.');
    }

    /**
     * Update the status (Approve/Reject).
     */
    public function updateStatus(Request $request, Submission $submission)
    {
        $request->validate([
            'status' => 'required|in:approved,returned,rejected',
            'note' => 'nullable|string',
        ]);

        $user = auth()->user();

        // Check if user is the CURRENT approver
        $approval = $submission->approvals()
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderBy('order')
            ->first();

        if (! $approval) {
            abort(403, 'You are not authorized to approve this submission at this stage.');
        }

        DB::transaction(function () use ($request, $submission, $approval, $user) {
            // 1. Update My Approval status
            $approval->update([
                'status' => $request->status,
                'note' => $request->note,
            ]);

            Log::info('Submission Status Updated', [
                'submission_id' => $submission->id,
                'user_id' => $user->id,
                'action' => $request->status, // Use $request->status as action
                'role' => $user->role->name ?? 'unknown',
            ]);

            // Log user action via Service
            $this->submissionService->logApprovalAction($submission, $request->status, $request->note);

            // 2. Handle Outcome (Global Status Update)
            if ($request->status === 'returned') {
                $submission->update(['status' => 'returned']);
            } elseif ($request->status === 'rejected') {
                $submission->update(['status' => 'rejected']);
            } elseif ($request->status === 'approved') {
                // Logic depends on 'approval_type' (Sequential vs Parallel)
                $approvalType = $submission->form->approval_type;

                if ($approvalType === 'parallel') {
                    // PARALLEL: Check if ALL approvers have approved
                    $pendingCount = $submission->approvals()
                        ->where('status', 'pending')
                        ->count();

                    if ($pendingCount === 0) {
                        // All approvers have approved -> Fully Approved
                        $submission->update(['status' => 'approved']);
                    }
                    // If still pending approvals, submission stays pending (waiting for others)
                } else {
                    // SEQUENTIAL: Check if there is a NEXT approval in sequence
                    $nextApproval = $submission->approvals()
                        ->where('status', 'pending')
                        ->where('order', '>', $approval->order)
                        ->orderBy('order')
                        ->first();

                    if ($nextApproval) {
                        // Move to next step
                        $submission->update(['current_step' => $nextApproval->order]);

                        // Notify Next Approver
                        Notification::send($nextApproval->user, new NewSubmissionCreated($submission));
                    } else {
                        // No more approvals -> Fully Approved
                        $submission->update(['status' => 'approved']);
                    }
                }
            }

            // Notify User
            Notification::send($submission->user, new SubmissionStatusUpdated($submission, $user, $request->status));
        });

        return back()->with('success', 'Submission status updated.');
    }

    /**
     * Display the specified submission.
     */
    public function show(Submission $submission)
    {
        // Authorization via Policy
        Gate::authorize('view', $submission);

        $submission->load(['form.fields', 'values', 'approvals.user', 'user', 'logs.user']);

        // Check if current user uses 'view' or 'approve' rights
        // Policy handles this.

        // Need to provide structured values map
        $values = [];
        foreach ($submission->values as $val) {
            $fieldId = $val->form_field_id;
            // Decode value if JSON (for files or array)
            // But usually we send raw, frontend parses.
            // However, for files, we stored JSON.
            $values[$fieldId] = $val->value;
        }

        return Inertia::render('User/Submissions/Show', [
            'submission' => $submission,
            'values' => $values,
            'canApprove' => Gate::allows('approve', $submission),
            'canEdit' => Gate::allows('update', $submission),
        ]);
    }

    /**
     * Download or stream a file from Google Drive.
     */
    public function downloadFile(Submission $submission, \App\Models\SubmissionValue $value)
    {
        // Authorization via Policy
        Gate::authorize('download', $submission);

        // Verify the value belongs to the submission
        if ($value->submission_id !== $submission->id) {
            abort(404);
        }

        // $value->value contains the path or JSON info.
        // For 'file' type, we stored JSON with 'status' => 'uploaded' and 'path' or similar?
        // Wait, in store() we did:
        // $value = json_encode(['status' => 'uploading'...])
        // Updated by Job to: 'documents/filename.ext' (raw string? or JSON?)
        // Job: $submissionValue->update(['value' => $googlePath]);
        // So final value is just the path string.

        if (str_contains($value->value, '"status":"uploading"')) {
            return response()->json(['message' => 'File is currently being processed. Please try again in a few moments.'], 202);
        }

        if (str_contains($value->value, '"status":"failed"')) {
            return response()->json(['message' => 'File upload failed. Please edit the submission and re-upload the file.'], 422);
        }

        $path = $value->value;

        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = \Illuminate\Support\Facades\Storage::disk('google');

        // Check if exists
        if (! $disk->exists($path)) {
            abort(404, 'File not found on server.');
        }

        $filename = basename($path);

        // Check request specifically for 'inline' view
        if (request()->has('inline')) {
            $file = $disk->get($path);
            $mime = $disk->mimeType($path);

            return response($file, 200)->header('Content-Type', $mime);
        }

        return $disk->download($path, $filename);
    }

    /**
     * View a file within the app layout.
     */
    public function viewFile(Submission $submission, \App\Models\SubmissionValue $value, $filename = null)
    {
        // Authorization via Policy
        Gate::authorize('download', $submission);

        // Verify the value belongs to the submission
        if ($value->submission_id !== $submission->id) {
            abort(404);
        }

        $path = $value->value;

        if (! \Illuminate\Support\Facades\Storage::disk('google')->exists($path)) {
            abort(404, 'File not found on Google Drive.');
        }

        // Try to get Google Drive Metadata (ID or WebViewLink)
        // With masbug/flysystem-google-drive-ext, getMetadata might return 'extra_metadata' with ID
        $disk = \Illuminate\Support\Facades\Storage::disk('google');
        // $metadata = $disk->getMetadata($path); // Generic Flysystem

        // Alternatively, use the adapter if needed, but standard metadata might hold it.
        // For simplicity, let's assume we can get the ID from metadata or the path if it WAS the ID (but here path is 'documents/filename').

        // We will try to fetch the file's ID or WebViewLink.
        $googleViewLink = null;
        try {
            // This specific adapter often exposes methods or metadata
            // For now, let's just pass a flag or try to get metadata
            // If we can't reliably get the link without deeper inspection, we might fail.
            // However, 'masbug' adapter usually supports `getUrl` which returns a viewable URL if public,
            // OR we can get the 'id' from metadata.

            // Let's try to get resources.
            // $adapter = $disk->getAdapter();
            // If it's the standard one, it uses the service.

            // A safe way is to check metadata
            // $meta = $disk->getMetadata($path);
            // $fileId = $meta['path'] ?? $path; // In some configs path IS id.

            // If we can't easily get the ID, we might need to skip this.
            // But let's assume valid metadata retrieval:
            /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
            $disk = \Illuminate\Support\Facades\Storage::disk('google');

            // Strategy: Get the public/download URL and extract the ID from it.
            // This is safer than using internal metadata methods and faster than listContents.
            // Standard Drive URL: https://drive.google.com/uc?id=XYZ&export=download
            // OR https://drive.google.com/file/d/XYZ/view

            $url = $disk->url($path);
            $fileId = null;

            // 1. Try to extract ID from Query Param (id=XYZ)
            parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $queryParams);
            if (isset($queryParams['id'])) {
                $fileId = $queryParams['id'];
            }

            // 2. If not found, try regex for /d/XYZ/ pattern
            if (! $fileId && preg_match('/\/d\/([a-zA-Z0-9_-]+)/', $url, $matches)) {
                $fileId = $matches[1];
            }

            if ($fileId) {
                $ext = strtolower(pathinfo($filename ?? $path, PATHINFO_EXTENSION));

                // Construct URL based on Extension
                if (in_array($ext, ['xls', 'xlsx', 'csv'])) {
                    $googleViewLink = "https://docs.google.com/spreadsheets/d/{$fileId}/edit";
                } elseif (in_array($ext, ['ppt', 'pptx'])) {
                    $googleViewLink = "https://docs.google.com/presentation/d/{$fileId}/edit";
                } elseif (in_array($ext, ['doc', 'docx'])) {
                    $googleViewLink = "https://docs.google.com/document/d/{$fileId}/edit";
                }
            }
        } catch (\Exception $e) {
            // content not found or error
            Log::error('SubmissionController: Error fetching Google Drive metadata/ID.', [
                'submission_id' => $submission->id,
                'path' => $path,
                'error' => $e->getMessage(),
            ]);
        }

        $fileName = $filename ?? basename($path);
        $extension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
        $isImage = in_array($extension, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']);
        $isPdf = $extension === 'pdf';

        return Inertia::render('User/Submissions/FileViewer', [
            'submission' => $submission->load('form'),
            'fileUrl' => route('submissions.download', [$submission->id, $value->id]).'?inline=1',
            'fileName' => $fileName,
            'fileType' => $isImage ? 'image' : ($isPdf ? 'pdf' : 'other'),
            'googleViewLink' => $googleViewLink,
        ]);
    }

    /**
     * Show the form for editing the returned submission.
     */
    public function edit(Submission $submission)
    {
        // Authorization via Policy
        Gate::authorize('update', $submission);

        if ($submission->status !== 'returned') {
            abort(403, 'Only returned submissions can be edited.');
        }

        $form = $submission->form->load('fields');

        // Prepare Form Data (similar to create)
        $formData = $form->toArray();
        $formData['fields'] = $form->fields->map(function ($field) {
            $fieldArray = $field->toArray();
            if (! empty($field->settings)) {
                return array_merge($fieldArray, $field->settings);
            }

            return $fieldArray;
        });

        // Load existing values
        $submission->load('values.field');
        $values = [];
        foreach ($submission->values as $value) {
            $values[$value->field->name] = $value->value;
            // Decode JSON if needed (for files/checkboxes)
            // But FormRenderer usually expects raw value or specific format.
            // For file, we stored JSON {status: ..., original_name: ...}
            // Frontend might need to handle this.
        }

        return Inertia::render('User/Submissions/Edit', [
            'form' => $formData,
            'submission' => $submission,
            'initialValues' => $values,
        ]);
    }

    public function update(Request $request, Submission $submission)
    {
        // Authorization via Policy
        Gate::authorize('update', $submission);

        $form = $submission->form;

        // 1. Validation via Service
        $rules = $this->submissionService->getValidationRules($form, $submission);
        $request->validate($rules);

        // 2. Update Submission via Service
        $this->submissionService->updateSubmission($submission, $request);

        return redirect()->route('submissions.show', $submission->id)->with('success', 'Submission updated successfully.');
    }
}

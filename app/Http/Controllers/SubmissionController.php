<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Notifications\NewSubmissionCreated;
use App\Notifications\SubmissionStatusUpdated;
use App\Services\GoogleDriveService;
use App\Services\SubmissionService;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class SubmissionController extends Controller
{
    protected $submissionService;

    protected $googleDriveService;

    public function __construct(SubmissionService $submissionService, GoogleDriveService $googleDriveService)
    {
        $this->submissionService = $submissionService;
        $this->googleDriveService = $googleDriveService;
    }

    /**
     * Display a listing of available forms and my submissions.
     */
    public function index(Request $request)
    {
        $rawSearch = trim((string) $request->input('search', ''));
        $escapedSearch = $rawSearch !== ''
            ? str_replace(['%', '_'], ['\\%', '\\_'], $rawSearch)
            : '';
        $status = $request->input('status');
        $activeStatus = ($status && $status !== 'all') ? $status : null;

        // 1. Available Forms (Active only)
        $forms = Form::where('is_active', true)
            ->when($escapedSearch !== '', function ($query) use ($escapedSearch) {
                $query->where(function ($q) use ($escapedSearch) {
                    $q->where('name', 'like', "%{$escapedSearch}%")
                        ->orWhere('description', 'like', "%{$escapedSearch}%");
                });
            })
            ->get();

        // Reusable submission search constraint (subject, form name, submitter, field/file values, ID)
        $applySubmissionSearch = function ($query, bool $includeUser = false) use ($escapedSearch, $rawSearch) {
            $query->where(function ($q) use ($escapedSearch, $rawSearch, $includeUser) {
                $q->where('subject', 'like', "%{$escapedSearch}%")
                    ->orWhereHas('form', fn ($f) => $f->where('name', 'like', "%{$escapedSearch}%"))
                    ->orWhereHas('values', fn ($v) => $v->where('value', 'like', "%{$escapedSearch}%"));

                if ($includeUser) {
                    $q->orWhereHas('user', function ($u) use ($escapedSearch) {
                        $u->where('name', 'like', "%{$escapedSearch}%")
                            ->orWhere('email', 'like', "%{$escapedSearch}%");
                    });
                }

                if (ctype_digit($rawSearch)) {
                    $q->orWhere('id', (int) $rawSearch);
                }
            });
        };

        $fileValuesRelation = fn ($q) => $q
            ->whereHas('field', fn ($f) => $f->where('type', 'file'))
            ->with('field:id,label,type');

        // 2. My Submissions
        $user = auth()->user();
        $mySubmissions = Submission::with(['form', 'approvals.user', 'values' => $fileValuesRelation])
            ->where('user_id', $user->id)
            ->when($escapedSearch !== '', function ($query) use ($applySubmissionSearch) {
                $applySubmissionSearch($query, false);
            })
            ->when($activeStatus, function ($query, $status) {
                $query->where('status', $status);
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $mySubmissions->getCollection()->transform(function (Submission $submission) {
            $submission->setAttribute('file_links', $this->googleDriveService->extractFileLinks($submission));
            $submission->unsetRelation('values');

            return $submission;
        });

        // 3. Incoming Approvals (For current user)
        // For SEQUENTIAL: only show if current_step == my order
        // For PARALLEL: show all pending approvals (all approvers can act simultaneously)
        $incomingApprovals = SubmissionApproval::where('user_id', $user->id)
            ->where('status', 'pending')
            ->whereHas('submission', function ($q) use ($escapedSearch, $applySubmissionSearch) {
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

                if ($escapedSearch !== '') {
                    $applySubmissionSearch($q, true);
                }
            })
            ->with(['submission.form', 'submission.user', 'submission.values' => $fileValuesRelation])
            ->latest()
            ->paginate(10, ['*'], 'approvals_page')
            ->withQueryString();

        $incomingApprovals->getCollection()->transform(function (SubmissionApproval $approval) {
            if ($approval->submission) {
                $approval->submission->setAttribute(
                    'file_links',
                    $this->googleDriveService->extractFileLinks($approval->submission)
                );
                $approval->submission->unsetRelation('values');
            }

            return $approval;
        });

        // 4. Approval History (For current user)
        $approvalHistory = SubmissionApproval::where('user_id', $user->id)
            ->whereIn('status', ['approved', 'rejected', 'returned']) // Processed states
            ->when($activeStatus, function ($query, $status) {
                $query->where('status', $status);
            })
            ->when($escapedSearch !== '', function ($query) use ($applySubmissionSearch) {
                $query->whereHas('submission', function ($q) use ($applySubmissionSearch) {
                    $applySubmissionSearch($q, true);
                });
            })
            ->with(['submission.form', 'submission.user', 'submission.values' => $fileValuesRelation])
            ->latest('updated_at') // Sort by when decision was made
            ->paginate(10, ['*'], 'history_page')
            ->withQueryString();

        $approvalHistory->getCollection()->transform(function (SubmissionApproval $approval) {
            if ($approval->submission) {
                $approval->submission->setAttribute(
                    'file_links',
                    $this->googleDriveService->extractFileLinks($approval->submission)
                );
                $approval->submission->unsetRelation('values');
            }

            return $approval;
        });

        return Inertia::render('User/Forms/Index', [
            'forms' => $forms,
            'mySubmissions' => Inertia::defer(fn () => $mySubmissions),
            'incomingApprovals' => Inertia::defer(fn () => $incomingApprovals),
            'approvalHistory' => Inertia::defer(fn () => $approvalHistory),
            'filters' => [
                'search' => $rawSearch,
                'status' => $activeStatus ?? 'all',
                'tab' => $request->input('tab'),
            ],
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
        if (! $form->is_active) {
            abort(404, 'Form is not active.');
        }

        // 1. Validation via Service
        $rules = $this->submissionService->getValidationRules($form, null, $request);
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
            'note' => 'nullable|string|max:10000',
        ]);

        $sanitizedNote = HtmlSanitizer::sanitize($request->input('note'));

        $user = auth()->user();

        if ($submission->status !== 'pending') {
            abort(403, 'Submission is no longer pending approval.');
        }

        // Check if user is the CURRENT approver
        $approvalQuery = $submission->approvals()
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderBy('order');

        if ($submission->form?->approval_type === 'sequential') {
            $approvalQuery->where('order', $submission->current_step);
        }

        $approval = $approvalQuery->first();

        if (! $approval) {
            abort(403, 'You are not authorized to approve this submission at this stage.');
        }

        DB::transaction(function () use ($sanitizedNote, $request, $submission, $approval, $user) {
            // 1. Update My Approval status
            $approval->update([
                'status' => $request->status,
                'note' => $sanitizedNote,
            ]);

            Log::info('Submission Status Updated', [
                'submission_id' => $submission->id,
                'user_id' => $user->id,
                'action' => $request->status, // Use $request->status as action
                'role' => $user->role->name ?? 'unknown',
            ]);

            // Log user action via Service
            $this->submissionService->logApprovalAction($submission, $request->status, $sanitizedNote);

            // 2. Handle Outcome (Global Status Update)
            $reachedFinalDecision = false;
            if ($request->status === 'returned') {
                $submission->update(['status' => 'returned']);
            } elseif ($request->status === 'rejected') {
                $submission->update(['status' => 'rejected']);
                $reachedFinalDecision = true;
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
                        $this->submissionService->markReadyForProcessingIfConfigured($submission);
                        $reachedFinalDecision = true;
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
                        $this->submissionService->markReadyForProcessingIfConfigured($submission);
                        $reachedFinalDecision = true;
                    }
                }
            }

            // Notify User (Email is sent only when final global status is approved or rejected)
            Notification::send($submission->user, new SubmissionStatusUpdated($submission, $user, $request->status, $reachedFinalDecision));
        });

        return back()->with('success', 'Submission status updated.');
    }

    /**
     * Revert an approved/decided approval step back to pending with a required reason.
     */
    public function revertApproval(Request $request, Submission $submission, SubmissionApproval $approval)
    {
        $validated = $request->validate([
            'reason' => 'required|string|min:3|max:1000',
        ]);

        $submission->load('form');
        $user = auth()->user();

        $check = $this->submissionService->canRevertApproval($user, $submission, $approval);
        if (! $check['allowed']) {
            return back()->with('error', $check['reason'] ?? 'Cannot revert this approval.');
        }

        $this->submissionService->revertApproval($submission, $approval, $user, $validated['reason']);

        return back()->with('success', 'Approval decision has been reverted.');
    }

    /**
     * Force-complete remaining pending approvals as approved (Superadmin only).
     */
    public function forceComplete(Request $request, Submission $submission)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if ($user->role?->key !== 'superadmin') {
            abort(403, 'Only Superadmin can finalize pending approvals.');
        }

        $validated = $request->validate([
            'reason' => 'required|string|min:3|max:1000',
            'skip_processor' => 'nullable|boolean',
        ], [
            'reason.required' => 'Alasan penyelesaian wajib diisi.',
        ]);

        if (! in_array($submission->status, ['pending', 'returned'], true)) {
            return back()->with('error', 'Hanya pengajuan berstatus pending atau returned yang dapat diselesaikan.');
        }

        $done = $this->submissionService->forceCompleteApproval(
            $submission,
            $user,
            $validated['reason'],
            (bool) ($validated['skip_processor'] ?? false)
        );

        return back()->with(
            $done ? 'success' : 'error',
            $done ? 'Approval pengajuan telah ditandai selesai.' : 'Pengajuan gagal diselesaikan.'
        );
    }

    /**
     * Bulk force-complete multiple pending submissions (Superadmin only).
     */
    public function bulkForceComplete(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if ($user->role?->key !== 'superadmin') {
            abort(403, 'Only Superadmin can finalize pending approvals.');
        }

        $validated = $request->validate([
            'submission_ids' => 'required|array|min:1',
            'submission_ids.*' => 'integer|exists:submissions,id',
            'reason' => 'required|string|min:3|max:1000',
            'skip_processor' => 'nullable|boolean',
        ], [
            'reason.required' => 'Alasan penyelesaian wajib diisi.',
        ]);

        $count = $this->submissionService->bulkForceCompleteApprovals(
            $validated['submission_ids'],
            $user,
            $validated['reason'],
            (bool) ($validated['skip_processor'] ?? false)
        );

        if ($count === 0) {
            return back()->with('warning', 'Tidak ada pengajuan berstatus pending atau returned yang perlu diselesaikan.');
        }

        return back()->with('success', "{$count} pengajuan berhasil ditandai selesai.");
    }

    /**
     * Permanently delete a single submission (Superadmin only).
     */
    public function destroy(Submission $submission)
    {
        Gate::authorize('delete', $submission);

        /** @var \App\Models\User $user */
        $user = auth()->user();
        $deleted = $this->submissionService->deleteSubmission($submission, $user);

        if (! $deleted) {
            return back()->with('error', 'Pengajuan gagal dihapus atau sudah tidak ditemukan.');
        }

        $previousPath = parse_url(url()->previous(), PHP_URL_PATH);
        $showPath = parse_url(route('submissions.show', $submission->id), PHP_URL_PATH);

        if ($previousPath === $showPath) {
            return redirect()->route('admin.archives.index')
                ->with('success', "Pengajuan #{$submission->id} berhasil dihapus permanen.");
        }

        return back()->with('success', "Pengajuan #{$submission->id} berhasil dihapus permanen.");
    }

    /**
     * Permanently delete multiple submissions in bulk (Superadmin only).
     */
    public function bulkDestroy(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        if ($user->role?->key !== 'superadmin') {
            abort(403, 'Only Superadmin can delete submissions.');
        }

        $validated = $request->validate([
            'submission_ids' => 'required|array|min:1',
            'submission_ids.*' => 'integer|exists:submissions,id',
        ]);

        $count = $this->submissionService->bulkDeleteSubmissions($validated['submission_ids'], $user);

        if ($count === 0) {
            return back()->with('warning', 'Tidak ada pengajuan yang dihapus.');
        }

        return back()->with('success', "{$count} pengajuan berhasil dihapus permanen.");
    }

    /**
     * Display the specified submission.
     */
    public function show(Submission $submission)
    {
        // Authorization via Policy
        Gate::authorize('view', $submission);

        $submission->load([
            'form.fields',
            'form.processor:id,name,email,avatar',
            'processor:id,name,email,avatar',
            'values',
            'approvals.user',
            'user',
            'logs.user',
        ]);

        $currentUser = auth()->user();
        foreach ($submission->approvals as $approval) {
            $check = $this->submissionService->canRevertApproval($currentUser, $submission, $approval);
            $approval->setAttribute('can_revert', $check['allowed']);
        }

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
            'canProcess' => Gate::allows('process', $submission),
            'canForceComplete' => $currentUser->role?->key === 'superadmin' && in_array($submission->status, ['pending', 'returned'], true),
            'canDelete' => Gate::allows('delete', $submission),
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

        $fileInfo = $this->googleDriveService->parseStoredFileValue($value->value);

        if ($fileInfo['status'] === 'uploading') {
            return response()->json(['message' => 'File is currently being processed. Please try again in a few moments.'], 202);
        }

        if ($fileInfo['status'] === 'failed') {
            return response()->json(['message' => 'File upload failed. Please edit the submission and re-upload the file.'], 422);
        }

        $path = $fileInfo['path'];
        if (! $path) {
            abort(404, 'File not found on server.');
        }

        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = \Illuminate\Support\Facades\Storage::disk('google');

        // Check if exists
        if (! $disk->exists($path)) {
            abort(404, 'File not found on server.');
        }

        $filename = $fileInfo['original_name'] ?: basename($path);

        // Check request specifically for 'inline' view
        if (request()->has('inline')) {
            $file = $disk->get($path);
            $mime = $disk->mimeType($path);

            return response($file, 200)->header('Content-Type', $mime);
        }

        return $disk->download($path, $filename);
    }

    /**
     * Redirect directly to the file on Google Drive in a new tab.
     */
    public function viewFile(Submission $submission, \App\Models\SubmissionValue $value, $filename = null)
    {
        // Authorization via Policy
        Gate::authorize('download', $submission);

        // Verify the value belongs to the submission
        if ($value->submission_id !== $submission->id) {
            abort(404);
        }

        $fileInfo = $this->googleDriveService->parseStoredFileValue($value->value);

        if ($fileInfo['status'] === 'uploading') {
            return response()->json(['message' => 'File is currently being processed. Please try again in a few moments.'], 202);
        }

        if ($fileInfo['status'] === 'failed') {
            return response()->json(['message' => 'File upload failed. Please edit the submission and re-upload the file.'], 422);
        }

        // Fast path: direct Google Drive URL is already cached in DB
        if (! empty($fileInfo['google_url']) && $this->isTrustedGoogleDriveUrl($fileInfo['google_url'])) {
            return redirect()->away($fileInfo['google_url']);
        }

        $path = $fileInfo['path'];
        if (! $path) {
            abort(404, 'File not found on Google Drive.');
        }

        // Legacy fallback: resolve Google Drive file ID once and persist it for future clicks
        $driveInfo = $this->googleDriveService->resolveDriveInfo($path);
        if ($driveInfo && $this->isTrustedGoogleDriveUrl($driveInfo['google_url'])) {
            $value->update([
                'value' => json_encode([
                    'status' => 'uploaded',
                    'path' => $path,
                    'original_name' => $fileInfo['original_name'] ?: ($filename ?? basename($path)),
                    'google_file_id' => $driveInfo['google_file_id'],
                    'google_url' => $driveInfo['google_url'],
                ]),
            ]);

            return redirect()->away($driveInfo['google_url']);
        }

        /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
        $disk = \Illuminate\Support\Facades\Storage::disk('google');
        if (! $disk->exists($path)) {
            abort(404, 'File not found on Google Drive.');
        }

        return $disk->download($path, $fileInfo['original_name'] ?: ($filename ?? basename($path)));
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
            if (! $value->field) {
                continue;
            }

            if ($value->field->type === 'checkbox' && is_string($value->value)) {
                $decoded = json_decode($value->value, true);
                $values[$value->field->name] = is_array($decoded) ? $decoded : [];
            } else {
                $values[$value->field->name] = $value->value;
            }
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
        $rules = $this->submissionService->getValidationRules($form, $submission, $request);
        $request->validate($rules);

        // 2. Update Submission via Service
        $this->submissionService->updateSubmission($submission, $request);

        return redirect()->route('submissions.show', $submission->id)->with('success', 'Submission updated successfully.');
    }

    /**
     * Validate that an external viewer URL strictly points to Google Drive / Docs over HTTPS.
     */
    private function isTrustedGoogleDriveUrl(string $url): bool
    {
        $parts = parse_url($url);
        if (! is_array($parts)) {
            return false;
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        return $scheme === 'https' && in_array($host, ['drive.google.com', 'docs.google.com'], true);
    }
}

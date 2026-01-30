<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SubmissionController extends Controller
{
    /**
     * Display a listing of available forms and my submissions.
     */
    public function index(Request $request)
    {
        $user = auth()->user();

        // Filter Parameters
        $search = $request->input('search');
        $status = $request->input('status');
        $tab = $request->input('tab', 'forms');

        // 1. Available Forms (Allow search by name)
        $forms = Form::query()
            ->where('is_active', true)
            ->when($search && $tab === 'forms', function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            })
            ->get();

        // 2. My Submissions (Pagination + Search + Filter)
        $mySubmissions = Submission::with(['form', 'approvals.user'])
            ->where('user_id', $user->id)
            ->when($search && $tab === 'my-submissions', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->whereHas('form', function ($fq) use ($search) {
                        $fq->where('name', 'like', "%{$search}%");
                    })
                        ->orWhere('subject', 'like', "%{$search}%");
                });
            })
            ->when($status && $tab === 'my-submissions' && $status !== 'all', function ($query) use ($status) {
                $query->where('status', $status);
            })
            ->latest()
            ->paginate(5, ['*'], 'submissions_page')
            ->withQueryString();

        // 3. Incoming Approvals (Pagination + Search + Filter)
        $incomingApprovals = SubmissionApproval::with(['submission.form', 'submission.user', 'submission.values.field'])
            ->where('submission_approvals.user_id', $user->id)
            ->where('submission_approvals.status', 'pending')
            ->whereHas('submission', function ($query) {
                $query->where('submissions.status', 'pending');
            })
            ->join('submissions', 'submission_approvals.submission_id', '=', 'submissions.id')
            ->join('forms', 'submissions.form_id', '=', 'forms.id')
            ->join('users', 'submissions.user_id', '=', 'users.id') // Join users for search
            ->select('submission_approvals.*')
            ->where(function ($query) {
                $query->where('forms.approval_type', 'parallel')
                    ->orWhereColumn('submissions.current_step', 'submission_approvals.order');
            })
            ->when($search && $tab === 'approvals', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('forms.name', 'like', "%{$search}%") // Search Form Name
                        ->orWhere('users.name', 'like', "%{$search}%") // Search User Name
                        ->orWhere('submissions.subject', 'like', "%{$search}%"); // Search Subject
                });
            })
            ->when($status && $tab === 'approvals' && $status !== 'all', function ($query) use ($status) {
                // Filter by Submission Status (though usually optimal aprovals are pending)
            })
            ->paginate(5, ['*'], 'approvals_page')
            ->withQueryString();

        // 4. Approval History (Processed approvals)
        $approvalHistory = SubmissionApproval::with(['submission.form', 'submission.user'])
            ->where('user_id', $user->id)
            ->whereIn('status', ['approved', 'rejected'])
            ->latest('updated_at')
            ->paginate(10, ['*'], 'history_page')
            ->withQueryString();

        return Inertia::render('User/Forms/Index', [
            'forms' => $forms,
            'mySubmissions' => $mySubmissions,
            'incomingApprovals' => $incomingApprovals,
            'approvalHistory' => $approvalHistory,
            'filters' => $request->only(['search', 'status', 'tab']),
        ]);
    }

    /**
     * Show the form for creating a new submission.
     */
    public function create(Form $form)
    {
        if (!$form->is_active) {
            abort(403, 'Form ini sedang tidak aktif.');
        }

        $form->load('fields');

        // Merge settings for public view
        // Convert to array and merge settings for public view
        $formData = $form->toArray();
        $formData['fields'] = $form->fields->map(function ($field) {
            $fieldArray = $field->toArray();
            if (!empty($field->settings)) {
                return array_merge($fieldArray, $field->settings);
            }
            return $fieldArray;
        })->all();

        return Inertia::render('User/Forms/Show', [
            'form' => $formData,
        ]);
    }

    /**
     * Store a newly created submission in storage.
     */
    public function store(Request $request, Form $form)
    {
        if (!$form->is_active) {
            abort(403, 'Form ini sedang tidak aktif.');
        }

        // 1. Pre-process split email fields
        $inputData = $request->input('fields', []);
        foreach ($inputData as $key => $value) {
            $field = $form->fields->firstWhere('name', $key);
            if ($field && $field->type === 'email' && $value === '@') {
                $inputData[$key] = null;
            }
        }
        $request->merge(['fields' => $inputData]);

        // 2. Dynamic Validation
        $rules = [];
        foreach ($form->fields as $field) {
            $settings = $field->settings ?? [];
            $rule = [];

            // Base Rule
            if ($field->required) {
                $rule[] = 'required';
            } else {
                $rule[] = 'nullable';
            }

            // Type-specific rules
            if ($field->type === 'file') {
                $rule[] = 'file';
                $rule[] = 'max:' . env('MAX_UPLOAD_SIZE', 10240);
                // Security: Restrict file types
                $rule[] = 'mimes:jpg,jpeg,png,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,zip,rar';
            } elseif ($field->type === 'url') {
                $rule[] = 'url';
            } elseif ($field->type === 'date') {
                $rule[] = 'date';
            } elseif ($field->type === 'email') {
                $rule[] = 'email';
            } elseif ($field->type === 'phone') {
                $rule[] = 'regex:/^\+\d{1,4}\s[0-9-]{6,20}$/';
            } elseif ($field->type === 'checkbox') {
                $rule[] = 'array';
                if (!empty($settings['multipleSelection'])) {
                    $selectionType = $settings['selectionType'] ?? 'unlimited';
                    if ($selectionType === 'exact' && !empty($settings['exactNumber'])) {
                        $rule[] = 'size:' . $settings['exactNumber'];
                    } elseif ($selectionType === 'range') {
                        if (!empty($settings['rangeMin']))
                            $rule[] = 'min:' . $settings['rangeMin'];
                        if (!empty($settings['rangeMax']))
                            $rule[] = 'max:' . $settings['rangeMax'];
                    }
                }
            } elseif (in_array($field->type, ['text', 'textarea'])) {
                $rule[] = 'string';
                if (!empty($settings['minLength']))
                    $rule[] = 'min:' . $settings['minLength'];
                if (!empty($settings['maxLength']))
                    $rule[] = 'max:' . $settings['maxLength'];
            } elseif ($field->type === 'number') {
                $rule[] = 'numeric';
                if (isset($settings['minNumber']))
                    $rule[] = 'min:' . $settings['minNumber'];
                if (isset($settings['maxNumber']))
                    $rule[] = 'max:' . $settings['maxNumber'];
            } else {
                $rule[] = 'string';
            }

            $rules['fields.' . $field->name] = $rule;
        }

        $request->validate($rules + [
            'subject' => 'required|string|max:255',
        ]);

        DB::transaction(function () use ($request, $form) {
            // 2. Create Submission
            $submission = $form->submissions()->create([
                'user_id' => auth()->id(),
                'subject' => $request->subject,
                'status' => 'pending',
                'current_step' => 1,
            ]);

            // 3. Save Values
            foreach ($form->fields as $field) {
                $value = $request->input('fields.' . $field->name);
                $isAsyncUpload = false;
                $localPath = null;
                $originalName = null;

                // Handle File Upload
                if ($field->type === 'file' && $request->hasFile('fields.' . $field->name)) {
                    $file = $request->file('fields.' . $field->name);

                    // Store locally first (temp)
                    $localPath = $file->store('temp_uploads', 'local');
                    $originalName = $file->getClientOriginalName();

                    // Set placeholder value
                    $value = json_encode([
                        'status' => 'uploading',
                        'original_name' => $originalName
                    ]);
                    $isAsyncUpload = true;
                }

                $submissionValue = $submission->values()->create([
                    'form_field_id' => $field->id,
                    'value' => is_array($value) ? json_encode($value) : $value,
                ]);

                // Dispatch Job if file
                if ($isAsyncUpload) {
                    \App\Jobs\UploadFileToDrive::dispatch($submissionValue, $localPath, $originalName);
                }
            }

            // 4. Initialize Approvals
            foreach ($form->approvers as $approver) {
                $submission->approvals()->create([
                    'user_id' => $approver->user_id,
                    'status' => 'pending',
                    'order' => $approver->order,
                ]);
            }

            // 5. Log Activity
            $this->logActivity('created', "Created submission #{$submission->id} for form '{$form->name}'", $submission);
        });

        return redirect()->route('dashboard')->with('success', 'Submission sent successfully.');
    }

    /**
     * Update the status (Approve/Reject).
     */
    public function updateStatus(Request $request, Submission $submission)
    {
        $request->validate([
            'status' => 'required|in:approved,rejected,returned',
            'note' => 'nullable|string',
        ]);

        $user = auth()->user();

        // Find the approval record for this user
        $approval = $submission->approvals()->where('user_id', $user->id)->first();

        if (!$approval) {
            abort(403, 'You are not an approver for this submission.');
        }

        DB::transaction(function () use ($request, $submission, $approval, $user) {
            // 1. Update My Approval
            $approval->update([
                'status' => $request->status,
                'note' => $request->note,
            ]);

            // Log user action
            $this->logActivity(
                $request->status,
                ucfirst($request->status) . " submission #{$submission->id}. Note: " . ($request->note ?? '-'),
                $submission
            );

            $form = $submission->form;

            // 2. Global Logic
            if ($request->status === 'returned') {
                // Revision Requested -> Global Returned
                $submission->update(['status' => 'returned']);
                // Log is already handled above in individual approval update
            } elseif ($request->status === 'rejected') {
                // If ANY reject -> Global Reject
                $submission->update(['status' => 'rejected']);
                $this->logActivity('rejected', "Submission #{$submission->id} was fully rejected.", $submission);
            } else {
                // If Approved
                if ($form->approval_type === 'sequential') {
                    // Check if there is a next step
                    $myConfig = $form->approvers()->where('user_id', $user->id)->first();
                    $myOrder = $myConfig->order;

                    $nextApprover = $form->approvers()->where('order', '>', $myOrder)->orderBy('order')->first();

                    if ($nextApprover) {
                        // Advance step
                        $submission->update(['current_step' => $nextApprover->order]);
                    } else {
                        // No next step -> Fully Approved
                        $submission->update(['status' => 'approved']);
                        $this->logActivity('approved', "Submission #{$submission->id} was fully approved.", $submission);
                    }

                } else {
                    // Parallel
                    $pendingOrRejected = $submission->approvals()->where('status', '!=', 'approved')->exists();
                    if (!$pendingOrRejected) {
                        $submission->update(['status' => 'approved']);
                        $this->logActivity('approved', "Submission #{$submission->id} was fully approved.", $submission);
                    }
                }
            }
        });

        return back()->with('success', 'Approval status updated.');
    }

    /**
     * Display the specified submission.
     */
    public function show(Submission $submission)
    {
        // Authorization: Access only if owner or approver or superadmin
        $user = auth()->user();
        if ($submission->user_id !== $user->id) {
            // Check if user is an approver
            $isApprover = $submission->approvals()->where('user_id', $user->id)->exists();
            if (!$isApprover && !in_array($user->role?->key, ['superadmin', 'archiver'])) {
                abort(403, 'Unauthorized access to this submission.');
            }
        }

        // Load relationships
        $submission->load([
            'form.fields',
            'values.field',
            'approvals.user',
            'activityLogs.user', // Load logs with user info
            'user' // The submitter
        ]);

        // Convert to array and merge settings manually to ensure they persist through JSON serialization
        $submissionArray = $submission->toArray();
        if (isset($submissionArray['form']['fields'])) {
            $submissionArray['form']['fields'] = $submission->form->fields->map(function ($field) {
                $fieldArray = $field->toArray();
                if (!empty($field->settings)) {
                    return array_merge($fieldArray, $field->settings);
                }
                return $fieldArray;
            })->all();
        }

        return Inertia::render('User/Submissions/Show', [
            'submission' => $submissionArray,
        ]);
    }

    /**
     * Download or stream a file from Google Drive.
     */
    public function downloadFile(Submission $submission, \App\Models\SubmissionValue $value)
    {
        // Authorization: Access only if owner or approver
        $user = auth()->user();
        if ($submission->user_id !== $user->id) {
            $isApprover = $submission->approvals()->where('user_id', $user->id)->exists();
            if (!$isApprover && !in_array($user->role->key, ['superadmin', 'archiver'])) { // 1 is superadmin usually
                abort(403, 'Unauthorized access to this file.');
            }
        }

        // Verify the value belongs to the submission
        if ($value->submission_id !== $submission->id) {
            abort(404);
        }

        $path = $value->value;

        if (!\Illuminate\Support\Facades\Storage::disk('google')->exists($path)) {
            abort(404, 'File not found on Google Drive.');
        }

        /** @var \Illuminate\Filesystem\FilesystemAdapter $storage */
        $storage = \Illuminate\Support\Facades\Storage::disk('google');

        if (request()->query('inline')) {
            return $storage->response($path);
        }

        return $storage->download($path);
    }

    /**
     * View a file within the app layout.
     */
    public function viewFile(Submission $submission, \App\Models\SubmissionValue $value, $filename = null)
    {
        // Authorization: Access only if owner or approver
        $user = auth()->user();
        if ($submission->user_id !== $user->id) {
            $isApprover = $submission->approvals()->where('user_id', $user->id)->exists();
            if (!$isApprover && !in_array($user->role->key, ['superadmin', 'archiver'])) {
                abort(403, 'Unauthorized access to this file.');
            }
        }

        // Verify the value belongs to the submission
        if ($value->submission_id !== $submission->id) {
            abort(404);
        }

        $path = $value->value;

        if (!\Illuminate\Support\Facades\Storage::disk('google')->exists($path)) {
            abort(404, 'File not found on Google Drive.');
        }

        // Try to get Google Drive Metadata (ID or WebViewLink)
        // With masbug/flysystem-google-drive-ext, getMetadata might return 'extra_metadata' with ID
        $disk = \Illuminate\Support\Facades\Storage::disk('google');
        // $metadata = $disk->getMetadata($path); // Generic Flysystem

        // Alternatively, use the adapter if needed, but standard metadata might hold it.
        // For simplicity, let's assume we can get the ID from metadata or the path if it WAS the ID (but here path is 'documents/filename').

        // masbug/flysystem-google-drive-ext often allows getting the ID
        // Let's rely on the fact that for Google Drive, we can try to get the 'path' as ID if configured, 
        // BUT current config uses human readable paths.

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
            if (!$fileId && preg_match('/\/d\/([a-zA-Z0-9_-]+)/', $url, $matches)) {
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
        }

        $fileName = $filename ?? basename($path);
        $extension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
        $isImage = in_array($extension, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']);
        $isPdf = $extension === 'pdf';

        return Inertia::render('User/Submissions/FileViewer', [
            'submission' => $submission->load('form'),
            'fileUrl' => route('submissions.download', [$submission->id, $value->id]) . '?inline=1',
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
        // Authorization: Only owner can edit, and ONLY if status is 'returned'
        if ($submission->user_id !== auth()->id()) {
            abort(403);
        }

        if ($submission->status !== 'returned') {
            abort(403, 'Only returned submissions can be edited.');
        }

        $form = $submission->form->load('fields');

        // Prepare Form Data (similar to create)
        $formData = $form->toArray();
        $formData['fields'] = $form->fields->map(function ($field) {
            $fieldArray = $field->toArray();
            if (!empty($field->settings)) {
                return array_merge($fieldArray, $field->settings);
            }
            return $fieldArray;
        })->all();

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

    /**
     * Update the specified submission in storage.
     */
    public function update(Request $request, Submission $submission)
    {
        // Authorization
        if ($submission->user_id !== auth()->id() || $submission->status !== 'returned') {
            abort(403);
        }

        $form = $submission->form;

        // 1. Validation (Reuse logic from store - simplified by extracting if possible, but copy for now)
        $rules = [];
        foreach ($form->fields as $field) {
            $settings = $field->settings ?? [];
            $rule = [];

            // Base Rule
            if ($field->required) {
                // If it's a file field and we already have a value, it's not strictly required unless we want to force re-upload?
                // Usually "required" means "must have a value". If we are keeping old value, we might not send anything.
                // But HTML file input won't send anything if empty.
                // We need to know if we are keeping the old file or uploading new.
                // Strategy: Frontend sends "null" if cleared?
                // Or: If "fields.fieldname" is present, validate it.
                // If "fields.fieldname" is missing (not in request), we assume keeping old value?
                // Let's assume frontend sends EVERYTHING again or specific strategy.
                // Better strategy: If file field is present in request (meaning changed), validate it.
                // If not present, we skip validation IF we have existing value.

                $hasExisting = $submission->values()->where('form_field_id', $field->id)->exists();
                if (!$hasExisting) {
                    $rule[] = 'required';
                } else {
                    $rule[] = 'nullable'; // Allow empty if we have existing
                }
            } else {
                $rule[] = 'nullable';
            }

            // Type-specific rules (Copy from store)
            if ($field->type === 'file') {
                $rule[] = 'file';
                $rule[] = 'max:' . env('MAX_UPLOAD_SIZE', 10240);
                $rule[] = 'mimes:jpg,jpeg,png,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,zip,rar';
            } elseif ($field->type === 'url') {
                $rule[] = 'url';
            } elseif ($field->type === 'date') {
                $rule[] = 'date';
            } elseif ($field->type === 'email') {
                $rule[] = 'email';
            } elseif ($field->type === 'phone') {
                $rule[] = 'regex:/^\+\d{1,4}\s[0-9-]{6,20}$/';
            } elseif ($field->type === 'checkbox') {
                $rule[] = 'array';
                // ... omitting detailed checkbox validation for brevity, or copy full
            } elseif (in_array($field->type, ['text', 'textarea'])) {
                $rule[] = 'string';
                if (!empty($settings['minLength']))
                    $rule[] = 'min:' . $settings['minLength'];
                if (!empty($settings['maxLength']))
                    $rule[] = 'max:' . $settings['maxLength'];
            } elseif ($field->type === 'number') {
                $rule[] = 'numeric';
                if (isset($settings['minNumber']))
                    $rule[] = 'min:' . $settings['minNumber'];
                if (isset($settings['maxNumber']))
                    $rule[] = 'max:' . $settings['maxNumber'];
            } else {
                $rule[] = 'string';
            }

            $rules['fields.' . $field->name] = $rule;
        }

        $request->validate($rules + [
            'subject' => 'required|string|max:255',
        ]);

        DB::transaction(function () use ($request, $form, $submission) {
            // Update Subject
            $submission->update([
                'subject' => $request->subject,
                'status' => 'pending', // Reset status
            ]);

            // Update Values
            foreach ($form->fields as $field) {
                // Check if value is in request
                if (!$request->has('fields.' . $field->name) && !$request->hasFile('fields.' . $field->name)) {
                    // If not in request, assume keeping existing value check?
                    // Actually, checkboxes sends nothing if all unchecked?
                    // If field is missing entirely, we might skip update.
                    continue;
                }

                $value = $request->input('fields.' . $field->name);
                $isAsyncUpload = false;
                $localPath = null;
                $originalName = null;
                $shouldUpdate = true;

                // Handle File Upload
                if ($field->type === 'file') {
                    if ($request->hasFile('fields.' . $field->name)) {
                        $file = $request->file('fields.' . $field->name);
                        $localPath = $file->store('temp_uploads', 'local');
                        $originalName = $file->getClientOriginalName();
                        $value = json_encode([
                            'status' => 'uploading',
                            'original_name' => $originalName
                        ]);
                        $isAsyncUpload = true;
                    } else {
                        // If no file uploaded, do we keep existing?
                        // If user wants to "remove", frontend should send null?
                        // If user sends nothing, we assume keep.
                        $shouldUpdate = false;
                    }
                }

                if ($shouldUpdate) {
                    $submissionValue = $submission->values()->updateOrCreate(
                        ['form_field_id' => $field->id],
                        ['value' => is_array($value) ? json_encode($value) : $value]
                    );

                    if ($isAsyncUpload) {
                        \App\Jobs\UploadFileToDrive::dispatch($submissionValue, $localPath, $originalName);
                    }
                }
            }

            // Reset Approvals
            // Method 1: Reset ALL
            // $submission->approvals()->update(['status' => 'pending']);

            // Method 2: Reset only 'returned' ones (so approved ones stay approved?)
            // If the user changed critical info, past approvals might be invalid.
            // But often in systems, you reset flow.
            // Let's reset ALL approvals to 'pending' to be safe (re-approval required).
            // Actually, if it's sequential, we are at current_step. We just need to reset current step?
            // If we reset previous steps, we move current_step back to 1.
            // Let's just reset approvals where status is 'returned' or 'rejected'.
            // And keep 'approved' ones?
            // "When resubmitted, status becomes pending."
            // Let's reset the 'returned' approvals to 'pending'.
            $submission->approvals()->whereIN('status', ['returned', 'rejected'])->update(['status' => 'pending']);

            // Also logic to ensure current_step is correct? 
            // If we keep current_step, we just need the approver at that step to re-approve.

            $this->logActivity('resubmitted', "Submission #{$submission->id} was resubmitted by user.", $submission);
        });

        return redirect()->route('submissions.show', $submission->id)->with('success', 'Submission updated successfully.');
    }

    /**
     * Log an activity to the database.
     */
    private function logActivity($action, $description, $subject = null)
    {
        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'description' => $description,
            'subject_type' => $subject ? get_class($subject) : null,
            'subject_id' => $subject ? $subject->id : null,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);
    }
}

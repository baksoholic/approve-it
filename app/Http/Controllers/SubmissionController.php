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
            ->when($search && $tab === 'forms', function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            })
            ->get();

        // 2. My Submissions (Pagination + Search + Filter)
        $mySubmissions = Submission::with(['form', 'approvals.user'])
            ->where('user_id', $user->id)
            ->when($search && $tab === 'my-submissions', function ($query) use ($search) {
                $query->whereHas('form', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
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
                        ->orWhere('users.name', 'like', "%{$search}%"); // Search User Name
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

        return Inertia::render('User/Dashboard', [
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
        $form->load('fields');
        return Inertia::render('User/Forms/Show', [
            'form' => $form,
        ]);
    }

    /**
     * Store a newly created submission in storage.
     */
    public function store(Request $request, Form $form)
    {
        // 1. Dynamic Validation
        $rules = [];
        foreach ($form->fields as $field) {
            if ($field->required) {
                $rule = ['required'];
                if ($field->type === 'file') {
                    $rule[] = 'file';
                    $rule[] = 'max:' . env('MAX_UPLOAD_SIZE', 10240); // default 10MB
                }
                if ($field->type === 'number')
                    $rule[] = 'numeric';
                if ($field->type === 'text' || $field->type === 'textarea')
                    $rule[] = 'string';
                if ($field->type === 'url')
                    $rule[] = 'url';
                if ($field->type === 'date')
                    $rule[] = 'date';

                $rules['fields.' . $field->name] = $rule;
            } else {
                $rules['fields.' . $field->name] = ['nullable'];
            }
        }

        $request->validate($rules);

        DB::transaction(function () use ($request, $form) {
            // 2. Create Submission
            $submission = $form->submissions()->create([
                'user_id' => auth()->id(),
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
            'status' => 'required|in:approved,rejected',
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
            if ($request->status === 'rejected') {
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
        // Authorization: Access only if owner or approver (or superadmin if implemented)
        $user = auth()->user();
        if ($submission->user_id !== $user->id) {
            // Check if user is an approver
            $isApprover = $submission->approvals()->where('user_id', $user->id)->exists();
            if (!$isApprover) {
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

        return Inertia::render('User/Submissions/Show', [
            'submission' => $submission,
        ]);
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

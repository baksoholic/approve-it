<?php

namespace App\Http\Controllers;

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
    public function index()
    {
        $user = auth()->user();

        // 1. Available Forms (All forms for now)
        $forms = Form::all();

        // 2. My Submissions
        $mySubmissions = Submission::with(['form', 'approvals.user'])
            ->where('user_id', $user->id)
            ->latest()
            ->get();

        // 3. Incoming Approvals (Tasks for me)
        // I need to find submissions where:
        // - I am an approver (in submission_approvals)
        // - The approval status is 'pending'
        // - AND (Parallel OR (Sequential AND current_step matches my order))

        // This query is a bit complex. Let's simplify:
        // Get all my pending approvals first.
        // Optimized SQL Query
        $incomingApprovals = SubmissionApproval::with(['submission.form', 'submission.user', 'submission.values.field'])
            ->where('submission_approvals.user_id', $user->id)
            ->where('submission_approvals.status', 'pending')
            ->whereHas('submission', function ($query) {
                $query->where('submissions.status', 'pending');
            })
            ->join('submissions', 'submission_approvals.submission_id', '=', 'submissions.id')
            ->join('forms', 'submissions.form_id', '=', 'forms.id')
            ->select('submission_approvals.*')
            ->where(function ($query) {
                $query->where('forms.approval_type', 'parallel')
                    ->orWhereColumn('submissions.current_step', 'submission_approvals.order');
            })
            ->get();

        return Inertia::render('User/Dashboard', [
            'forms' => $forms,
            'mySubmissions' => $mySubmissions,
            'incomingApprovals' => $incomingApprovals,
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
                if ($field->type === 'text')
                    $rule[] = 'string';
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
            // We create records for ALL approvers defined in the form.
            foreach ($form->approvers as $approver) {
                $submission->approvals()->create([
                    'user_id' => $approver->user_id,
                    'status' => 'pending',
                    'order' => $approver->order,
                ]);
            }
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

            $form = $submission->form;

            // 2. Global Logic
            if ($request->status === 'rejected') {
                // If ANY reject -> Global Reject
                $submission->update(['status' => 'rejected']);
            } else {
                // If Approved
                if ($form->approval_type === 'sequential') {
                    // Check if there is a next step
                    // Find my order
                    $myConfig = $form->approvers()->where('user_id', $user->id)->first();
                    $myOrder = $myConfig->order;

                    // Is there an order > myOrder?
                    $nextApprover = $form->approvers()->where('order', '>', $myOrder)->orderBy('order')->first();

                    if ($nextApprover) {
                        // Advance step
                        $submission->update(['current_step' => $nextApprover->order]);
                    } else {
                        // No next step -> Fully Approved
                        $submission->update(['status' => 'approved']);
                    }

                } else {
                    // Parallel
                    // Check if ALL approvals are 'approved'
                    $pendingOrRejected = $submission->approvals()->where('status', '!=', 'approved')->exists();
                    if (!$pendingOrRejected) {
                        $submission->update(['status' => 'approved']);
                    }
                }
            }
        });

        return back()->with('success', 'Approval status updated.');
    }
}

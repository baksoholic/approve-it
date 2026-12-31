<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Models\User;
use App\Notifications\NewSubmissionCreated;
use App\Notifications\SubmissionReadyForProcessing;
use App\Notifications\SubmissionStatusUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class SubmissionService
{
    /**
     * Generate validation rules for dynamic form fields.
     */
    public function getValidationRules(Form $form, ?Submission $submission = null, ?Request $request = null): array
    {
        $rules = [];
        $maxUploadSize = config('filesystems.max_upload_size', 10240);

        foreach ($form->fields as $field) {
            $settings = $field->settings ?? [];
            $rule = [];

            if ($field->type === 'file') {
                $hasNewFile = $request ? $request->hasFile('fields.'.$field->name) : true;
                $hasValidExisting = false;

                if ($submission) {
                    $existingValue = $submission->values()->where('form_field_id', $field->id)->first();
                    if ($existingValue && filled($existingValue->value)) {
                        $hasValidExisting = ! str_contains($existingValue->value, '"status":"failed"');
                    }
                }

                if ($submission && ! $hasNewFile) {
                    // Preserve existing valid file without validating string metadata as an UploadedFile
                    if ($field->required && ! $hasValidExisting) {
                        $rule = [
                            'required',
                            'file',
                            'max:'.$maxUploadSize,
                            'mimes:jpg,jpeg,png,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,zip,rar',
                        ];
                    } else {
                        $rule = ['nullable'];
                    }
                } else {
                    $rule = [
                        ($field->required && ! ($submission && $hasValidExisting)) ? 'required' : 'nullable',
                        'file',
                        'max:'.$maxUploadSize,
                        'mimes:jpg,jpeg,png,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,zip,rar',
                    ];
                }

                $rules['fields.'.$field->name] = $rule;

                continue;
            }

            // Base Rule for non-file fields
            if ($field->required) {
                $rule[] = 'required';
            } else {
                $rule[] = 'nullable';
            }

            // Type-specific rules
            if ($field->type === 'url') {
                $rule[] = 'url';
            } elseif ($field->type === 'date') {
                $rule[] = 'date';
            } elseif ($field->type === 'email') {
                $rule[] = 'email';
            } elseif ($field->type === 'phone') {
                $rule[] = 'regex:/^\+\d{1,4}\s[0-9-]{6,20}$/';
            } elseif ($field->type === 'checkbox') {
                $rule[] = 'array';
                if (! empty($settings['multipleSelection'])) {
                    $selectionType = $settings['selectionType'] ?? 'unlimited';
                    if ($selectionType === 'exact' && ! empty($settings['exactNumber'])) {
                        $rule[] = 'size:'.$settings['exactNumber'];
                    } elseif ($selectionType === 'range') {
                        if (! empty($settings['rangeMin'])) {
                            $rule[] = 'min:'.$settings['rangeMin'];
                        }
                        if (! empty($settings['rangeMax'])) {
                            $rule[] = 'max:'.$settings['rangeMax'];
                        }
                    }
                }
            } elseif (in_array($field->type, ['text', 'textarea'])) {
                $rule[] = 'string';
                if (! empty($settings['minLength'])) {
                    $rule[] = 'min:'.$settings['minLength'];
                }
                if (! empty($settings['maxLength'])) {
                    $rule[] = 'max:'.$settings['maxLength'];
                }
            } elseif ($field->type === 'number') {
                $rule[] = 'numeric';
                if (isset($settings['minNumber'])) {
                    $rule[] = 'min:'.$settings['minNumber'];
                }
                if (isset($settings['maxNumber'])) {
                    $rule[] = 'max:'.$settings['maxNumber'];
                }
            } else {
                $rule[] = 'string';
            }

            $rules['fields.'.$field->name] = $rule;
        }

        $rules['subject'] = 'required|string|max:255';

        return $rules;
    }

    /**
     * Create a new submission.
     */
    public function createSubmission(Form $form, Request $request): Submission
    {
        // Collect pending file uploads to dispatch AFTER transaction commits
        $pendingUploads = [];

        $submission = DB::transaction(function () use ($form, $request, &$pendingUploads) {
            // 1. Create Submission
            $submission = $form->submissions()->create([
                'user_id' => auth()->id(),
                'subject' => $request->subject,
                'status' => 'pending',
                'current_step' => 1,
            ]);

            // 2. Save Values (returns pending uploads array)
            $pendingUploads = $this->saveFieldValues($form, $submission, $request);

            // 3. Initialize Approvals & Notify Approvers
            $approversToNotify = [];
            foreach ($form->approvers as $approver) {
                $submission->approvals()->create([
                    'user_id' => $approver->user_id,
                    'status' => 'pending',
                    'order' => $approver->order,
                ]);

                // For PARALLEL: notify ALL approvers immediately
                // For SEQUENTIAL: only notify order = 1 (first step)
                if ($form->approval_type === 'parallel') {
                    $approversToNotify[] = $approver->user;
                } elseif ($approver->order == 1) {
                    $approversToNotify[] = $approver->user;
                }
            }

            // Notify Approvers (Batch notification - reduces queue jobs)
            if (! empty($approversToNotify)) {
                Notification::send($approversToNotify, new NewSubmissionCreated($submission));
            }

            // 4. Log Activity
            $this->logActivity('created', "Created submission #{$submission->id} for form '{$form->name}'", $submission);

            return $submission;
        });

        // Dispatch file upload jobs AFTER transaction is committed
        // This prevents ModelNotFoundException due to race condition
        foreach ($pendingUploads as $upload) {
            \App\Jobs\UploadFileToDrive::dispatch(
                $upload['submissionValueId'],  // Pass ID, not model instance
                $upload['localPath'],
                $upload['originalName']
            )
                ->onQueue('file-uploads')
                ->delay(now()->addSeconds(2));
        }

        return $submission;
    }

    /**
     * Update an existing submission (Resubmit).
     */
    public function updateSubmission(Submission $submission, Request $request): Submission
    {
        // Collect pending file uploads to dispatch AFTER transaction commits
        $pendingUploads = [];

        $submission = DB::transaction(function () use ($submission, $request, &$pendingUploads) {
            $form = $submission->form;

            // 1. Update Subject & Status
            $wasReturnedByProcessor = $submission->processing_status === 'returned';

            $submission->update([
                'subject' => $request->subject,
                'status' => 'pending', // Reset status
                'processing_status' => null,
                'processed_by' => null,
                'processed_at' => null,
                'processing_note' => null,
            ]);

            // 2. Update Values (returns pending uploads array)
            $pendingUploads = $this->saveFieldValues($form, $submission, $request, true);

            // 3. Reset Approvals (if returned by post-approval processor, restart full approval chain)
            if ($wasReturnedByProcessor) {
                $submission->approvals()->update(['status' => 'pending']);
                $submission->update(['current_step' => 1]);
            } else {
                $submission->approvals()->whereIn('status', ['returned', 'rejected'])->update(['status' => 'pending']);
            }

            // 4. Sync current_step for sequential approvals & notify active approvers
            $approversToNotify = collect();
            if ($form->approval_type === 'parallel') {
                $approversToNotify = $submission->approvals()
                    ->where('status', 'pending')
                    ->with('user')
                    ->get()
                    ->pluck('user')
                    ->filter();
            } else {
                $nextApproval = $submission->approvals()
                    ->where('status', 'pending')
                    ->with('user')
                    ->orderBy('order')
                    ->first();

                if ($nextApproval) {
                    $submission->update(['current_step' => $nextApproval->order]);
                    if ($nextApproval->user) {
                        $approversToNotify->push($nextApproval->user);
                    }
                }
            }

            if ($approversToNotify->isNotEmpty()) {
                Notification::send($approversToNotify, new NewSubmissionCreated($submission));
            }

            // 5. Log Activity
            $this->logActivity('resubmitted', "Submission #{$submission->id} was resubmitted by user.", $submission);

            return $submission;
        });

        // Dispatch file upload jobs AFTER transaction is committed
        foreach ($pendingUploads as $upload) {
            \App\Jobs\UploadFileToDrive::dispatch(
                $upload['submissionValueId'],
                $upload['localPath'],
                $upload['originalName']
            )
                ->onQueue('file-uploads')
                ->delay(now()->addSeconds(2));
        }

        return $submission;
    }

    /**
     * Logic to save field values (Shared between Create and Update).
     * Returns array of pending file uploads to dispatch after transaction.
     */
    private function saveFieldValues(Form $form, Submission $submission, Request $request, $isUpdate = false): array
    {
        $pendingUploads = [];

        foreach ($form->fields as $field) {
            // Check if value is in request (important for Update)
            if ($isUpdate && ! $request->has('fields.'.$field->name) && ! $request->hasFile('fields.'.$field->name)) {
                continue;
            }

            $value = $request->input('fields.'.$field->name);
            $isAsyncUpload = false;
            $localPath = null;
            $originalName = null;
            $safeName = null;
            $shouldSave = true;

            // Handle File Upload
            if ($field->type === 'file') {
                if ($request->hasFile('fields.'.$field->name)) {
                    $file = $request->file('fields.'.$field->name);

                    $localPath = $file->store('temp_uploads', 'local');

                    $originalName = $file->getClientOriginalName();
                    $extension = $file->getClientOriginalExtension();
                    // Sanitize: remove directory separators and special chars that Google Drive may alter
                    $nameWithoutExt = pathinfo($originalName, PATHINFO_FILENAME);
                    $nameWithoutExt = str_replace(['/', '\\'], '', $nameWithoutExt);
                    // Replace problematic characters that Google Drive may change
                    $nameWithoutExt = str_replace([' ', '@', '#', '%', '&', '*', '!', '?', '<', '>', '|', '"', "'"], '-', $nameWithoutExt);
                    // Remove consecutive dashes and trim
                    $nameWithoutExt = preg_replace('/-+/', '-', $nameWithoutExt);
                    $nameWithoutExt = trim($nameWithoutExt, '-');

                    // Format: originalname-uniqueid.ext
                    // Using Uppercase 6-char random string for a neat "code-like" suffix
                    $uniqueId = strtoupper(\Illuminate\Support\Str::random(6));
                    $safeName = $nameWithoutExt.'-'.$uniqueId.'.'.$extension;

                    // Set placeholder value with local_path for recovery
                    $value = json_encode([
                        'status' => 'uploading',
                        'original_name' => $originalName,
                        'local_path' => $localPath,
                    ]);
                    $isAsyncUpload = true;
                } else {
                    // Update Mode: If no file uploaded, keep existing or skip?
                    // If we are in create mode, it might be null.
                    if ($isUpdate) {
                        // Only update if we have a file or explicit change logic.
                        // For now, if no file in request, we assumed 'continue' above unless field key exists but is null.
                        // But for file input, browser might not send anything if empty.
                        // The top check ($request->hasFile) handles presence.
                        // If we are here, it means key exists but no file?
                        $shouldSave = false;
                    }
                }
            }

            if ($shouldSave) {
                if ($isUpdate && $isAsyncUpload) {
                    $previousValue = $submission->values()->where('form_field_id', $field->id)->first();
                    if ($previousValue && filled($previousValue->value)) {
                        $prevData = json_decode($previousValue->value, true);
                        $prevLocalPath = is_array($prevData) ? ($prevData['local_path'] ?? null) : null;
                        if ($prevLocalPath && \Illuminate\Support\Facades\Storage::disk('local')->exists($prevLocalPath)) {
                            \Illuminate\Support\Facades\Storage::disk('local')->delete($prevLocalPath);
                        }
                    }
                }

                // Update or Create
                $submissionValue = $submission->values()->updateOrCreate(
                    ['form_field_id' => $field->id],
                    ['value' => is_array($value) ? json_encode($value) : $value]
                );

                // Collect pending upload instead of dispatching immediately
                if ($isAsyncUpload) {
                    $pendingUploads[] = [
                        'submissionValueId' => $submissionValue->id,
                        'localPath' => $localPath,
                        'originalName' => $safeName,
                    ];
                }
            }
        }

        return $pendingUploads;
    }

    /**
     * Helper to log activity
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

    /**
     * Log approval action for a submission.
     *
     * @param  Submission  $submission  The submission being approved/rejected
     * @param  string  $action  The action taken (approved, rejected, returned)
     * @param  string|null  $note  Optional note from the approver
     */
    public function logApprovalAction(Submission $submission, string $action, ?string $note = null)
    {
        $description = "Submission #{$submission->id} was {$action}";
        if ($note) {
            $description .= ' with note';
        }

        $this->logActivity($action, $description, $submission);
    }

    /**
     * Determine whether a user is allowed to revert a specific approval decision.
     *
     * @return array{allowed: bool, reason: ?string}
     */
    public function canRevertApproval(User $user, Submission $submission, SubmissionApproval $approval): array
    {
        if ($approval->submission_id !== $submission->id) {
            return ['allowed' => false, 'reason' => 'Approval record does not belong to this submission.'];
        }

        if ($submission->archived_at !== null) {
            return ['allowed' => false, 'reason' => 'Cannot revert approval on an archived submission.'];
        }

        if ($submission->processing_status === 'completed') {
            return ['allowed' => false, 'reason' => 'Cannot revert approval because this submission has already been processed by admin.'];
        }

        if ($approval->status === 'pending') {
            return ['allowed' => false, 'reason' => 'This approval is still pending and has not been decided yet.'];
        }

        $isOwnerApprover = (int) $approval->user_id === (int) $user->id;
        $isSuperAdmin = $user->role?->key === 'superadmin';

        if (! $isOwnerApprover && ! $isSuperAdmin) {
            return ['allowed' => false, 'reason' => 'You are not authorized to revert this approval.'];
        }

        if ($submission->form?->approval_type === 'sequential') {
            $laterProcessedExists = $submission->approvals()
                ->where('order', '>', $approval->order)
                ->where('status', '!=', 'pending')
                ->exists();

            if ($laterProcessedExists) {
                return ['allowed' => false, 'reason' => 'Subsequent approval step has already been processed and must be reverted first.'];
            }
        }

        return ['allowed' => true, 'reason' => null];
    }

    /**
     * Revert an approval decision back to pending and record an immutable audit log with the reason.
     */
    public function revertApproval(Submission $submission, SubmissionApproval $approval, User $actor, string $reason): void
    {
        $cleanReason = trim($reason);

        DB::transaction(function () use ($submission, $approval, $actor, $cleanReason) {
            $lockedSubmission = Submission::whereKey($submission->id)->lockForUpdate()->firstOrFail();
            $lockedApproval = SubmissionApproval::whereKey($approval->id)->with('user')->lockForUpdate()->firstOrFail();

            $previousStatus = $lockedApproval->status;
            $approverName = $lockedApproval->user?->name ?? 'Approver';

            $lockedApproval->update([
                'status' => 'pending',
                'note' => null,
            ]);

            $submissionUpdate = [
                'status' => 'pending',
                'processing_status' => null,
                'processed_by' => null,
                'processed_at' => null,
                'processing_note' => null,
            ];
            if ($lockedSubmission->form?->approval_type === 'sequential') {
                $submissionUpdate['current_step'] = $lockedApproval->order;
            }
            $lockedSubmission->update($submissionUpdate);

            $description = "Approval by {$approverName} (Step {$lockedApproval->order}, previously {$previousStatus}) was reverted by {$actor->name}. Reason: {$cleanReason}";
            $this->logActivity('reverted', $description, $lockedSubmission);

            if ($lockedSubmission->user) {
                Notification::send($lockedSubmission->user, new SubmissionStatusUpdated($lockedSubmission, $actor, 'reverted'));
            }
        });
    }

    /**
     * Mark a fully-approved submission as ready for post-approval processing if the form has an assigned processor.
     */
    public function markReadyForProcessingIfConfigured(Submission $submission): void
    {
        $submission->loadMissing(['form.processor', 'user']);

        $processor = $submission->form?->processor;
        if (! $processor) {
            return;
        }

        $submission->update([
            'processing_status' => 'pending',
            'processed_by' => null,
            'processed_at' => null,
            'processing_note' => null,
        ]);

        Notification::send($processor, new SubmissionReadyForProcessing($submission));
    }

    /**
     * Execute post-approval processing action (complete or return for revision).
     */
    public function processSubmission(Submission $submission, User $actor, string $action, ?string $note = null): void
    {
        $cleanNote = $note !== null ? trim($note) : null;

        DB::transaction(function () use ($submission, $actor, $action, $cleanNote) {
            $locked = Submission::whereKey($submission->id)->with(['user', 'form'])->lockForUpdate()->firstOrFail();

            if ($action === 'complete') {
                $locked->update([
                    'processing_status' => 'completed',
                    'processed_by' => $actor->id,
                    'processed_at' => now(),
                    'processing_note' => $cleanNote ?: null,
                ]);

                $description = "Submission #{$locked->id} was processed/completed by {$actor->name}";
                if ($cleanNote) {
                    $description .= ". Note: {$cleanNote}";
                }

                $this->logActivity('processed', $description, $locked);

                if ($locked->user) {
                    Notification::send($locked->user, new SubmissionStatusUpdated($locked, $actor, 'processed'));
                }

                return;
            }

            // Return for revision by processor
            $locked->update([
                'status' => 'returned',
                'processing_status' => 'returned',
                'processed_by' => $actor->id,
                'processed_at' => now(),
                'processing_note' => $cleanNote ?: null,
            ]);

            $description = "Submission #{$locked->id} was returned by processor {$actor->name}";
            if ($cleanNote) {
                $description .= ". Note: {$cleanNote}";
            }

            $this->logActivity('returned', $description, $locked);

            if ($locked->user) {
                Notification::send($locked->user, new SubmissionStatusUpdated($locked, $actor, 'returned'));
            }
        });
    }

    /**
     * Force-complete remaining pending or stuck returned approvals on a submission by Superadmin
     * (e.g. when an assigned approver was replaced, unavailable, or a returned flow is stuck).
     */
    public function forceCompleteApproval(Submission $submission, User $actor, string $reason, bool $skipProcessor = false): bool
    {
        $cleanReason = trim($reason);
        $completed = false;

        DB::transaction(function () use ($submission, $actor, $cleanReason, $skipProcessor, &$completed) {
            $locked = Submission::whereKey($submission->id)->with(['form.processor', 'user'])->lockForUpdate()->first();
            if (! $locked || ! in_array($locked->status, ['pending', 'returned'], true)) {
                return;
            }

            $overrideNote = "[Diselesaikan oleh Superadmin {$actor->name}] {$cleanReason}";

            $locked->approvals()
                ->whereIn('status', ['pending', 'returned'])
                ->update([
                    'status' => 'approved',
                    'note' => $overrideNote,
                    'updated_at' => now(),
                ]);

            $locked->update([
                'status' => 'approved',
                'processing_status' => null,
                'processed_by' => null,
                'processed_at' => null,
                'processing_note' => null,
            ]);

            if (! $skipProcessor && $locked->form?->processor) {
                $this->markReadyForProcessingIfConfigured($locked);
            }

            $description = "Approval submission #{$locked->id} diselesaikan oleh Superadmin {$actor->name}. Reason: {$cleanReason}";
            $this->logActivity('force_approved', $description, $locked);

            if ($locked->user) {
                Notification::send($locked->user, new SubmissionStatusUpdated($locked, $actor, 'approved', true));
            }

            $completed = true;
        });

        return $completed;
    }

    /**
     * Force-complete multiple pending or stuck returned submissions by Superadmin.
     *
     * @param  array<int, int|string>  $submissionIds
     */
    public function bulkForceCompleteApprovals(array $submissionIds, User $actor, string $reason, bool $skipProcessor = false): int
    {
        $completedCount = 0;
        $submissions = Submission::whereIn('id', $submissionIds)
            ->whereIn('status', ['pending', 'returned'])
            ->get();

        foreach ($submissions as $submission) {
            if ($this->forceCompleteApproval($submission, $actor, $reason, $skipProcessor)) {
                $completedCount++;
            }
        }

        return $completedCount;
    }

    /**
     * Permanently delete a submission and its dependent records (Superadmin only).
     */
    public function deleteSubmission(Submission $submission, User $actor): bool
    {
        $deleted = false;

        DB::transaction(function () use ($submission, $actor, &$deleted) {
            $locked = Submission::whereKey($submission->id)->lockForUpdate()->first();
            if (! $locked) {
                return;
            }

            $submissionId = $locked->id;
            $subject = $locked->subject ?: 'No Subject';

            // Clean up polymorphic activity logs attached to this submission
            $locked->logs()->delete();

            // Values and approvals are removed by cascadeOnDelete foreign keys
            $locked->delete();

            ActivityLog::create([
                'user_id' => $actor->id,
                'action' => 'deleted_submission',
                'description' => "Submission #{$submissionId} ({$subject}) dihapus permanen oleh Superadmin {$actor->name}.",
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);

            $deleted = true;
        });

        return $deleted;
    }

    /**
     * Permanently delete multiple submissions in bulk (Superadmin only).
     *
     * @param  array<int, int|string>  $submissionIds
     */
    public function bulkDeleteSubmissions(array $submissionIds, User $actor): int
    {
        $deletedCount = 0;
        $submissions = Submission::whereIn('id', $submissionIds)->get();

        foreach ($submissions as $submission) {
            if ($this->deleteSubmission($submission, $actor)) {
                $deletedCount++;
            }
        }

        return $deletedCount;
    }
}

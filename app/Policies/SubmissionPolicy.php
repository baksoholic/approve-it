<?php

namespace App\Policies;

use App\Models\Submission;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class SubmissionPolicy
{
    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Submission $submission): bool
    {
        $roleKey = $user->role?->key;

        // 1. Superadmins & Archivers can access all documents (including Document Archives)
        if ($roleKey === 'superadmin' || $roleKey === 'archiver') {
            return true;
        }

        // 2. User who submitted the document
        if ((int) $submission->user_id === (int) $user->id) {
            return true;
        }

        // 3. Assigned approver for this submission
        if ($submission->approvals()->where('user_id', $user->id)->exists()) {
            return true;
        }

        // 4. Assigned post-approval processor can view submissions for their form (even before approval) or already processed by them
        if ($roleKey === 'processor') {
            if ((int) $submission->processed_by === (int) $user->id) {
                return true;
            }

            if ((int) $submission->form?->processor_id === (int) $user->id) {
                return true;
            }
        }

        return false;
    }

    /**
     * Determine whether the user can update the model (edit returned submission).
     */
    public function update(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id && $submission->status === 'returned';
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Submission $submission): bool
    {
        return $user->role?->key === 'superadmin';
    }

    /**
     * Determine whether the user can download files.
     */
    /**
     * Determine whether the user can download files.
     */
    public function download(User $user, Submission $submission): bool
    {
        return $this->view($user, $submission);
    }

    /**
     * Determine whether the user can approve/reject the submission.
     */
    public function approve(User $user, Submission $submission): bool
    {
        if ($submission->status !== 'pending') {
            return false;
        }

        $query = $submission->approvals()
            ->where('user_id', $user->id)
            ->where('status', 'pending');

        if ($submission->form?->approval_type === 'sequential') {
            $query->where('order', $submission->current_step);
        }

        return $query->exists();
    }

    /**
     * Determine whether the user can execute post-approval processing on the submission.
     */
    public function process(User $user, Submission $submission): bool
    {
        if ($submission->status !== 'approved' || $submission->processing_status !== 'pending') {
            return false;
        }

        if ($submission->archived_at !== null) {
            return false;
        }

        if ($user->role?->key === 'superadmin') {
            return true;
        }

        return $user->role?->key === 'processor'
            && (int) $submission->form?->processor_id === (int) $user->id;
    }
}

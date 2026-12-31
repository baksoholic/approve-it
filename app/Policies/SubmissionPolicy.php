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
        // 1. Owners can always view
        if ($submission->user_id === $user->id) {
            return true;
        }

        // 2. Approvers for this submission can view
        if ($submission->approvals()->where('user_id', $user->id)->exists()) {
            return true;
        }

        // 3. Superadmins/Archivers can view anything
        if ($user->role?->key === 'superadmin' || $user->role?->key === 'archiver') {
            return true;
        }

        // 4. Assigned post-approval processor can view submissions for their form
        if ($user->role?->key === 'processor' && (int) $submission->form?->processor_id === (int) $user->id) {
            return true;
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

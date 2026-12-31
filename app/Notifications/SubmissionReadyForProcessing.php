<?php

namespace App\Notifications;

use App\Models\Submission;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class SubmissionReadyForProcessing extends Notification implements ShouldQueue
{
    use Queueable;

    protected Submission $submission;

    public function __construct(Submission $submission)
    {
        $this->submission = $submission;
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toDatabase(object $notifiable): array
    {
        return $this->getNotificationData();
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->getNotificationData());
    }

    public function broadcastType(): string
    {
        return 'NewNotification';
    }

    /**
     * @return array<string, mixed>
     */
    protected function getNotificationData(): array
    {
        $author = $this->submission->user;
        $avatarUrl = $author?->avatar ? "/storage/{$author->avatar}" : null;

        return [
            'submission_id' => $this->submission->id,
            'actor_name' => $author?->name ?? 'User',
            'actor_avatar' => $avatarUrl,
            'message' => "Submission #{$this->submission->id} ({$this->submission->subject}) is approved and ready to process.",
            'action_url' => route('submissions.show', $this->submission->id),
            'status' => 'approved',
            'user_initials' => substr($author?->name ?? 'SY', 0, 2),
        ];
    }
}

<?php

namespace App\Notifications;

use App\Models\Submission;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class NewSubmissionCreated extends Notification implements ShouldQueue
{
    use Queueable;

    protected $submission;

    /**
     * Create a new notification instance.
     */
    public function __construct(Submission $submission)
    {
        $this->submission = $submission;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toDatabase(object $notifiable): array
    {
        return $this->getNotificationData();
    }

    /**
     * Get the broadcastable representation of the notification.
     */
    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->getNotificationData());
    }

    /**
     * Get the type of the notification for broadcasting.
     */
    public function broadcastType(): string
    {
        return 'NewNotification';
    }

    /**
     * Get notification data.
     */
    protected function getNotificationData(): array
    {
        $author = $this->submission->user;
        $avatarUrl = $author->avatar ? "/storage/{$author->avatar}" : null;

        return [
            'submission_id' => $this->submission->id,
            'actor_name' => $author->name,
            'actor_avatar' => $avatarUrl,
            'message' => "New submission from {$author->name}: {$this->submission->subject}",
            'action_url' => route('submissions.show', $this->submission->id),
            'status' => 'pending',
            'user_initials' => substr($author->name, 0, 2),
        ];
    }
}

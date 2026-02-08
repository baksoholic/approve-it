<?php

namespace App\Notifications;

use App\Models\Submission;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class SubmissionStatusUpdated extends Notification implements ShouldQueue
{
    use Queueable;

    protected $submission;

    protected $actor;

    protected $status;

    /**
     * Create a new notification instance.
     */
    public function __construct(Submission $submission, User $actor, string $status)
    {
        $this->submission = $submission;
        $this->actor = $actor;
        $this->status = $status;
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
        $avatar = $this->actor->avatar;
        $avatarUrl = $avatar ? "/storage/{$avatar}" : null;

        return [
            'submission_id' => $this->submission->id,
            'actor_name' => $this->actor->name,
            'actor_avatar' => $avatarUrl,
            'message' => "Submission #{$this->submission->id} was {$this->status} by {$this->actor->name}.",
            'action_url' => route('submissions.show', $this->submission->id),
            'status' => $this->status,
            'user_initials' => substr($this->actor->name, 0, 2),
        ];
    }
}

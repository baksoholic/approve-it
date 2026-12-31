<?php

namespace App\Notifications;

use App\Models\Submission;
use App\Services\MailConfigService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Messages\MailMessage;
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
        $channels = ['database', 'broadcast'];

        if (! empty($notifiable->email) && app(MailConfigService::class)->shouldNotifyApprovers()) {
            $channels[] = 'mail';
        }

        return $channels;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        app(MailConfigService::class)->applyConfig(null, true);
        $this->submission->loadMissing(['user', 'form']);

        $subjectTitle = $this->submission->subject ?: 'Tanpa Subjek';
        $formName = $this->submission->form?->name ?: 'Form Pengajuan';
        $authorName = $this->submission->user?->name ?: 'Pemohon';

        return (new MailMessage)
            ->subject("[ApproveIt] Permintaan Approval: {$subjectTitle} (#{$this->submission->id})")
            ->greeting("Halo, {$notifiable->name}")
            ->line("Ada pengajuan dokumen baru yang menunggu persetujuan Anda.")
            ->line("Nomor Pengajuan: #{$this->submission->id}")
            ->line("Judul / Perihal: {$subjectTitle}")
            ->line("Jenis Form: {$formName}")
            ->line("Pemohon: {$authorName}")
            ->action('Tinjau Pengajuan', route('submissions.show', [$this->submission->id, 'source' => 'approvals']))
            ->line('Mohon segera melakukan peninjauan melalui aplikasi.');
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

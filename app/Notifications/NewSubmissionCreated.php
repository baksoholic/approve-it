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
        $mailConfig = app(MailConfigService::class);
        $mailConfig->applyConfig(null, true);
        $brand = $mailConfig->getBrandData();

        $this->submission->loadMissing(['user', 'form']);

        $subjectTitle = $this->submission->subject ?: 'Tanpa Subjek';
        $formName = $this->submission->form?->name ?: 'Form Pengajuan';
        $authorName = $this->submission->user?->name ?: 'Pemohon';
        $subjectLine = "[{$brand['brandName']}] Permintaan Approval: {$subjectTitle} (#{$this->submission->id})";

        $mail = (new MailMessage)
            ->subject($subjectLine)
            ->view('emails.branded', [
                ...$brand,
                'subject' => $subjectLine,
                'badgeText' => 'Perlu Approval',
                'badgeBg' => '#fef3c7',
                'badgeColor' => '#92400e',
                'badgeBorder' => '#fde68a',
                'recipientName' => $notifiable->name,
                'introLines' => [
                    'Terdapat pengajuan dokumen baru yang membutuhkan peninjauan dan persetujuan Anda.',
                ],
                'details' => [
                    'Nomor Pengajuan' => "#{$this->submission->id}",
                    'Judul / Perihal' => $subjectTitle,
                    'Jenis Form' => $formName,
                    'Pemohon' => $authorName,
                ],
                'outroLines' => [
                    'Mohon segera melakukan peninjauan melalui aplikasi agar proses persetujuan dapat berjalan lancar.',
                ],
                'actionText' => 'Tinjau Pengajuan',
                'actionUrl' => route('submissions.show', [$this->submission->id, 'source' => 'approvals']),
            ]);

        if (! empty($brand['replyTo'])) {
            $mail->replyTo($brand['replyTo'], $brand['brandName']);
        }

        return $mail;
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

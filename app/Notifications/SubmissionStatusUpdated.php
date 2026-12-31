<?php

namespace App\Notifications;

use App\Models\Submission;
use App\Models\User;
use App\Services\MailConfigService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SubmissionStatusUpdated extends Notification implements ShouldQueue
{
    use Queueable;

    protected $submission;

    protected $actor;

    protected $status;

    protected bool $notifyByEmail;

    /**
     * Create a new notification instance.
     */
    public function __construct(Submission $submission, User $actor, string $status, bool $notifyByEmail = false)
    {
        $this->submission = $submission;
        $this->actor = $actor;
        $this->status = $status;
        $this->notifyByEmail = $notifyByEmail;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = ['database', 'broadcast'];

        if (
            $this->notifyByEmail
            && in_array($this->status, ['approved', 'rejected'], true)
            && ! empty($notifiable->email)
            && app(MailConfigService::class)->shouldNotifySubmitterFinal()
        ) {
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

        $this->submission->loadMissing('form');

        $isApproved = $this->status === 'approved';
        $statusLabel = $isApproved ? 'Disetujui (Approved)' : 'Ditolak (Rejected)';
        $subjectTitle = $this->submission->subject ?: 'Tanpa Subjek';
        $formName = $this->submission->form?->name ?: 'Form Pengajuan';
        $subjectLine = "[{$brand['brandName']}] Pengajuan #{$this->submission->id} {$statusLabel}";

        $outroLines = [];
        if ($isApproved && $this->submission->processing_status === 'pending') {
            $outroLines[] = 'Dokumen Anda saat ini diteruskan ke tahap tindak lanjut Admin Pemroses.';
        }

        $mail = (new MailMessage)
            ->subject($subjectLine)
            ->view('emails.branded', [
                ...$brand,
                'subject' => $subjectLine,
                'badgeText' => $isApproved ? 'Disetujui' : 'Ditolak',
                'badgeBg' => $isApproved ? '#ecfdf5' : '#fef2f2',
                'badgeColor' => $isApproved ? '#065f46' : '#991b1b',
                'badgeBorder' => $isApproved ? '#a7f3d0' : '#fecaca',
                'recipientName' => $notifiable->name,
                'introLines' => [
                    'Pengajuan dokumen Anda telah selesai ditinjau dengan status akhir: <strong>'.e($statusLabel).'</strong>.',
                ],
                'details' => [
                    'Nomor Pengajuan' => "#{$this->submission->id}",
                    'Judul / Perihal' => $subjectTitle,
                    'Jenis Form' => $formName,
                    'Keputusan Terakhir' => $this->actor->name,
                ],
                'outroLines' => $outroLines,
                'actionText' => 'Lihat Detail Pengajuan',
                'actionUrl' => route('submissions.show', [$this->submission->id, 'source' => 'my-submissions']),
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

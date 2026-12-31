<?php

namespace App\Notifications;

use App\Services\MailConfigService;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OtpNotification extends Notification
{

    public function __construct(
        protected string $token,
        protected string $action
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mailConfig = app(MailConfigService::class);
        $mailConfig->applyConfig(null, true);
        $brand = $mailConfig->getBrandData();

        $actionLabels = [
            'email_change' => 'Perubahan Email',
            'password_change' => 'Perubahan Password',
            'delete_account' => 'Penghapusan Akun',
        ];

        $actionLabel = $actionLabels[$this->action] ?? 'Verifikasi Akun';
        $subjectLine = "[{$brand['brandName']}] Kode Verifikasi OTP: {$this->token}";

        $mail = (new MailMessage)
            ->subject($subjectLine)
            ->view('emails.branded', [
                ...$brand,
                'subject' => $subjectLine,
                'badgeText' => 'Kode OTP',
                'badgeBg' => '#fef3c7',
                'badgeColor' => '#92400e',
                'badgeBorder' => '#fde68a',
                'recipientName' => $notifiable->name,
                'introLines' => [
                    'Anda mengajukan permintaan verifikasi untuk <strong>'.e($actionLabel).'</strong>. Gunakan kode verifikasi berikut:',
                ],
                'highlightCode' => $this->token,
                'outroLines' => [
                    'Kode ini berlaku selama <strong>10 menit</strong>. Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan email ini atau hubungi administrator.',
                ],
            ]);

        if (! empty($brand['replyTo'])) {
            $mail->replyTo($brand['replyTo'], $brand['brandName']);
        }

        return $mail;
    }
}

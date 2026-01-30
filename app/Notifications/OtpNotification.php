<?php

namespace App\Notifications;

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
        $actionLabels = [
            'email_change' => 'Email Change',
            'password_change' => 'Password Change',
            'delete_account' => 'Account Deletion',
        ];

        $actionLabel = $actionLabels[$this->action] ?? 'Verification';

        return (new MailMessage)
            ->subject("Your Verification Code: {$this->token}")
            ->greeting("Hello, {$notifiable->name}!")
            ->line("You requested to verify your **{$actionLabel}**.")
            ->line("Your verification code is:")
            ->line("# {$this->token}")
            ->line("This code will expire in 10 minutes.")
            ->line("If you did not request this, please ignore this email or contact support if you have concerns.");
    }
}

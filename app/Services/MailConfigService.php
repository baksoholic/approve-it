<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;

class MailConfigService
{
    public const CACHE_KEY = 'smtp_settings';

    public const SETTING_KEYS = [
        'smtp_enabled',
        'smtp_host',
        'smtp_port',
        'smtp_username',
        'smtp_password',
        'smtp_encryption',
        'smtp_from_address',
        'smtp_from_name',
        'smtp_reply_to',
        'smtp_footer_text',
        'smtp_notify_approvers',
        'smtp_notify_submitter_final',
    ];

    /**
     * Retrieve SMTP settings from cache/database with decrypted password.
     *
     * @return array<string, mixed>
     */
    public function getSettings(bool $fresh = false): array
    {
        if (! Schema::hasTable('settings')) {
            return $this->defaults();
        }

        if ($fresh) {
            Cache::forget(self::CACHE_KEY);
        }

        $raw = Cache::remember(self::CACHE_KEY, 600, function () {
            return Setting::whereIn('key', self::SETTING_KEYS)
                ->pluck('value', 'key')
                ->toArray();
        });

        $password = $raw['smtp_password'] ?? '';
        if ($password !== '') {
            try {
                $password = Crypt::decryptString($password);
            } catch (DecryptException $e) {
                // Fallback if stored unencrypted
            }
        }

        return [
            'smtp_enabled' => filter_var($raw['smtp_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'smtp_host' => (string) ($raw['smtp_host'] ?? ''),
            'smtp_port' => (int) ($raw['smtp_port'] ?? 587) ?: 587,
            'smtp_username' => (string) ($raw['smtp_username'] ?? ''),
            'smtp_password' => (string) $password,
            'smtp_encryption' => (string) ($raw['smtp_encryption'] ?? 'tls'),
            'smtp_from_address' => (string) ($raw['smtp_from_address'] ?? ''),
            'smtp_from_name' => (string) ($raw['smtp_from_name'] ?? config('app.name', 'ApproveIt')),
            'smtp_reply_to' => (string) ($raw['smtp_reply_to'] ?? ''),
            'smtp_footer_text' => (string) ($raw['smtp_footer_text'] ?? 'Yayasan Pendidikan Islam Tunas Harapan Ilahi — Sistem Persetujuan Dokumen Digital'),
            'smtp_notify_approvers' => array_key_exists('smtp_notify_approvers', $raw)
                ? filter_var($raw['smtp_notify_approvers'], FILTER_VALIDATE_BOOLEAN)
                : true,
            'smtp_notify_submitter_final' => array_key_exists('smtp_notify_submitter_final', $raw)
                ? filter_var($raw['smtp_notify_submitter_final'], FILTER_VALIDATE_BOOLEAN)
                : true,
        ];
    }

    /**
     * Apply SMTP configuration into Laravel runtime mail config.
     *
     * @param  array<string, mixed>|null  $overrides
     */
    public function applyConfig(?array $overrides = null, bool $fresh = false): bool
    {
        $settings = $overrides !== null
            ? array_merge($this->getSettings($fresh), $overrides)
            : $this->getSettings($fresh);

        $enabled = filter_var($settings['smtp_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $host = trim((string) ($settings['smtp_host'] ?? ''));

        if (! $enabled || $host === '') {
            return false;
        }

        $encryption = strtolower((string) ($settings['smtp_encryption'] ?? 'tls'));
        $scheme = $encryption === 'ssl' ? 'smtps' : 'smtp';

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.transport' => 'smtp',
            'mail.mailers.smtp.scheme' => $scheme,
            'mail.mailers.smtp.host' => $host,
            'mail.mailers.smtp.port' => (int) ($settings['smtp_port'] ?? 587) ?: 587,
            'mail.mailers.smtp.username' => $settings['smtp_username'] ?: null,
            'mail.mailers.smtp.password' => $settings['smtp_password'] ?: null,
        ]);

        $fromName = trim((string) ($settings['smtp_from_name'] ?? '')) ?: config('app.name', 'ApproveIt');
        $fromAddress = trim((string) ($settings['smtp_from_address'] ?? ''))
            ?: trim((string) ($settings['smtp_username'] ?? ''));

        config([
            'mail.from.name' => $fromName,
            ...( $fromAddress !== '' ? ['mail.from.address' => $fromAddress] : [] ),
        ]);

        Mail::purge('smtp');

        return true;
    }

    /**
     * Build shared branding data for email templates.
     *
     * @param  array<string, mixed>|null  $overrides
     * @return array<string, string>
     */
    public function getBrandData(?array $overrides = null, bool $fresh = false): array
    {
        $settings = $overrides !== null
            ? array_merge($this->getSettings($fresh), $overrides)
            : $this->getSettings($fresh);

        $brandName = trim((string) ($settings['smtp_from_name'] ?? '')) ?: config('app.name', 'ApproveIt');
        $footerText = trim((string) ($settings['smtp_footer_text'] ?? ''))
            ?: 'Yayasan Pendidikan Islam Tunas Harapan Ilahi — Sistem Persetujuan Dokumen Digital';
        $appUrl = rtrim((string) config('app.url', 'http://localhost'), '/');

        return [
            'brandName' => $brandName,
            'brandSubtitle' => 'Yayasan Pendidikan Islam Tunas Harapan Ilahi',
            'logoUrl' => $appUrl.'/img/logo/logo2.png',
            'footerText' => $footerText,
            'replyTo' => trim((string) ($settings['smtp_reply_to'] ?? '')),
        ];
    }

    public function shouldNotifyApprovers(): bool
    {
        $settings = $this->getSettings(true);

        if (! $settings['smtp_enabled'] || ! $settings['smtp_notify_approvers'] || trim($settings['smtp_host']) === '') {
            return false;
        }

        return $this->applyConfig($settings);
    }

    public function shouldNotifySubmitterFinal(): bool
    {
        $settings = $this->getSettings(true);

        if (! $settings['smtp_enabled'] || ! $settings['smtp_notify_submitter_final'] || trim($settings['smtp_host']) === '') {
            return false;
        }

        return $this->applyConfig($settings);
    }

    /**
     * Send a synchronous test email to verify SMTP credentials.
     *
     * @param  array<string, mixed>  $overrides
     */
    public function sendTestEmail(string $toEmail, array $overrides = []): void
    {
        $merged = array_merge($this->getSettings(true), $overrides, ['smtp_enabled' => true]);

        if (trim((string) ($merged['smtp_host'] ?? '')) === '') {
            throw new \InvalidArgumentException('SMTP Host wajib diisi terlebih dahulu.');
        }

        $this->applyConfig($merged);
        $brand = $this->getBrandData($merged);

        $viewData = [
            ...$brand,
            'subject' => "[{$brand['brandName']}] Test Koneksi Email SMTP",
            'badgeText' => 'Uji Koneksi',
            'badgeBg' => '#ecfdf5',
            'badgeColor' => '#065f46',
            'badgeBorder' => '#a7f3d0',
            'recipientName' => 'Administrator',
            'introLines' => [
                'Ini adalah email pengujian koneksi SMTP dan tampilan branding dari aplikasi <strong>'.e($brand['brandName']).'</strong>.',
                'Jika Anda menerima email ini, konfigurasi pengiriman email SMTP sudah berjalan dengan baik.',
            ],
            'details' => [
                'Aplikasi' => $brand['brandName'],
                'SMTP Host' => (string) ($merged['smtp_host'] ?? '-'),
                'Waktu Kirim' => now()->format('d M Y H:i:s'),
            ],
            'outroLines' => [],
            'actionText' => 'Buka Aplikasi',
            'actionUrl' => rtrim((string) config('app.url', 'http://localhost'), '/'),
        ];

        Mail::send('emails.branded', $viewData, function ($message) use ($toEmail, $brand) {
            $message->to($toEmail)
                ->subject("[{$brand['brandName']}] Test Koneksi Email SMTP");

            if (! empty($brand['replyTo'])) {
                $message->replyTo($brand['replyTo'], $brand['brandName']);
            }
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function defaults(): array
    {
        return [
            'smtp_enabled' => false,
            'smtp_host' => '',
            'smtp_port' => 587,
            'smtp_username' => '',
            'smtp_password' => '',
            'smtp_encryption' => 'tls',
            'smtp_from_address' => '',
            'smtp_from_name' => config('app.name', 'ApproveIt'),
            'smtp_reply_to' => '',
            'smtp_footer_text' => 'Yayasan Pendidikan Islam Tunas Harapan Ilahi — Sistem Persetujuan Dokumen Digital',
            'smtp_notify_approvers' => true,
            'smtp_notify_submitter_final' => true,
        ];
    }
}

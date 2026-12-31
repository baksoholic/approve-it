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

        $fromAddress = trim((string) ($settings['smtp_from_address'] ?? ''));
        if ($fromAddress !== '') {
            config([
                'mail.from.address' => $fromAddress,
                'mail.from.name' => trim((string) ($settings['smtp_from_name'] ?? '')) ?: config('app.name', 'ApproveIt'),
            ]);
        }

        Mail::purge('smtp');

        return true;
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

        $appName = config('app.name', 'ApproveIt');
        Mail::raw(
            "Halo,\n\nIni adalah email pengujian koneksi SMTP dari aplikasi {$appName}.\nJika Anda menerima email ini, konfigurasi SMTP Anda sudah berjalan dengan baik.\n\nWaktu kirim: ".now()->format('d M Y H:i:s'),
            function ($message) use ($toEmail, $appName) {
                $message->to($toEmail)
                    ->subject("[{$appName}] Test Koneksi Email SMTP");
            }
        );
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
            'smtp_notify_approvers' => true,
            'smtp_notify_submitter_final' => true,
        ];
    }
}

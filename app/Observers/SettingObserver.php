<?php

namespace App\Observers;

use App\Models\Setting;
use App\Services\MailConfigService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class SettingObserver
{
    /**
     * Google Drive related setting keys that require cache clear.
     */
    private const GOOGLE_DRIVE_KEYS = [
        'google_client_id',
        'google_client_secret',
        'google_refresh_token',
        'google_folder_id',
    ];

    /**
     * Handle the Setting "saved" event.
     *
     * Called when a setting is created or updated.
     */
    public function saved(Setting $setting): void
    {
        if ($this->isGoogleDriveSetting($setting->key)) {
            $this->clearGoogleDriveCache($setting->key);
        }

        if ($this->isSmtpSetting($setting->key)) {
            Cache::forget(MailConfigService::CACHE_KEY);
        }
    }

    /**
     * Handle the Setting "deleted" event.
     */
    public function deleted(Setting $setting): void
    {
        if ($this->isGoogleDriveSetting($setting->key)) {
            $this->clearGoogleDriveCache($setting->key);
        }

        if ($this->isSmtpSetting($setting->key)) {
            Cache::forget(MailConfigService::CACHE_KEY);
        }
    }

    /**
     * Check if the setting key is related to SMTP mail.
     */
    private function isSmtpSetting(string $key): bool
    {
        return in_array($key, MailConfigService::SETTING_KEYS, true);
    }

    /**
     * Check if the setting key is related to Google Drive.
     */
    private function isGoogleDriveSetting(string $key): bool
    {
        return in_array($key, self::GOOGLE_DRIVE_KEYS, true);
    }

    /**
     * Clear Google Drive related caches.
     */
    private function clearGoogleDriveCache(string $key): void
    {
        try {
            // Clear the settings cache
            Cache::forget('google_drive_settings');

            // Clear the storage disk cache
            Storage::forgetDisk('google');

            Log::info('SettingObserver: Cleared Google Drive cache', [
                'setting_key' => $key,
            ]);
        } catch (\Exception $e) {
            Log::error('SettingObserver: Failed to clear Google Drive cache', [
                'setting_key' => $key,
                'error' => $e->getMessage(),
            ]);
        }
    }
}

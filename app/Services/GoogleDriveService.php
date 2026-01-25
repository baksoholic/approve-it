<?php

namespace App\Services;

use App\Models\Setting;
use Google\Client;
use Google\Service\Drive;
use Illuminate\Support\Facades\Log;

class GoogleDriveService
{
    /**
     * Get the Google Drive storage quota.
     *
     * @return array|null
     */
    public function getQuota(): ?array
    {
        try {
            $settings = Setting::whereIn('key', [
                'google_client_id',
                'google_client_secret',
                'google_refresh_token'
            ])->pluck('value', 'key');

            if (!isset($settings['google_client_id'], $settings['google_client_secret'], $settings['google_refresh_token'])) {
                return null;
            }

            $client = new Client();
            $client->setClientId($settings['google_client_id']);

            // Decrypt Secret
            try {
                $secret = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_client_secret']);
            } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                $secret = $settings['google_client_secret'];
            }
            $client->setClientSecret($secret);

            // Decrypt Refresh Token
            try {
                $token = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_refresh_token']);
            } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                $token = $settings['google_refresh_token'];
            }
            $client->refreshToken($token);

            $service = new Drive($client);
            $about = $service->about->get(['fields' => 'storageQuota']);
            $quota = $about->getStorageQuota();

            $limit = (float) $quota->getLimit();
            $usage = (float) $quota->getUsage();

            // Total limit might be 0 for some types of accounts or unlimited, handle that
            $percentage = $limit > 0 ? round(($usage / $limit) * 100, 2) : 0;

            return [
                'total' => $limit,
                'used' => $usage,
                'percentage' => $percentage,
                'total_human' => $this->formatBytes($limit),
                'used_human' => $this->formatBytes($usage),
            ];
        } catch (\Exception $e) {
            Log::error('Google Drive Quota Error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Format bytes to human readable format.
     */
    private function formatBytes($bytes, $precision = 2)
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];

        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);

        $bytes /= pow(1024, $pow);

        return round($bytes, $precision) . ' ' . $units[$pow];
    }
}

<?php

namespace App\Services;

use App\Models\Setting;
use Google\Client;
use Google\Service\Drive;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class GoogleDriveService
{
    /**
     * Parse a stored submission file value (supports legacy path strings and JSON payloads).
     *
     * @return array{status: string, path: ?string, original_name: ?string, google_file_id: ?string, google_url: ?string, local_path: ?string, error: ?string}
     */
    public function parseStoredFileValue(?string $rawValue): array
    {
        if (! $rawValue) {
            return [
                'status' => 'empty',
                'path' => null,
                'original_name' => null,
                'google_file_id' => null,
                'google_url' => null,
                'local_path' => null,
                'error' => null,
            ];
        }

        $decoded = json_decode($rawValue, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            $status = $decoded['status'] ?? (isset($decoded['path']) ? 'uploaded' : 'unknown');
            $path = $decoded['path'] ?? null;
            $fileId = $decoded['google_file_id'] ?? null;
            $googleUrl = $decoded['google_url'] ?? ($fileId ? $this->buildViewUrl($fileId) : null);

            return [
                'status' => $status,
                'path' => $path,
                'original_name' => $decoded['original_name'] ?? ($path ? basename($path) : null),
                'google_file_id' => $fileId,
                'google_url' => $googleUrl,
                'local_path' => $decoded['local_path'] ?? null,
                'error' => $decoded['error'] ?? null,
            ];
        }

        // Legacy format: plain path string e.g. "documents/filename-ABC123.pdf"
        return [
            'status' => 'uploaded',
            'path' => $rawValue,
            'original_name' => basename($rawValue),
            'google_file_id' => null,
            'google_url' => null,
            'local_path' => null,
            'error' => null,
        ];
    }

    /**
     * Extract Google Drive file ID from a Flysystem Drive URL.
     */
    public function extractFileIdFromUrl(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $queryString = parse_url($url, PHP_URL_QUERY);
        if ($queryString) {
            parse_str($queryString, $queryParams);
            if (! empty($queryParams['id']) && is_string($queryParams['id'])) {
                return $queryParams['id'];
            }
        }

        if (preg_match('/\/d\/([a-zA-Z0-9_-]+)/', $url, $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Build direct Google Drive viewer URL in a new browser tab.
     */
    public function buildViewUrl(string $fileId): string
    {
        return "https://drive.google.com/file/d/{$fileId}/view";
    }

    /**
     * Resolve Google Drive file ID and direct view URL for a stored path.
     *
     * @return array{google_file_id: string, google_url: string}|null
     */
    public function resolveDriveInfo(string $path): ?array
    {
        try {
            /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
            $disk = Storage::disk('google');
            $url = $disk->url($path);
            $fileId = $this->extractFileIdFromUrl($url);

            if (! $fileId) {
                return null;
            }

            return [
                'google_file_id' => $fileId,
                'google_url' => $this->buildViewUrl($fileId),
            ];
        } catch (\Exception $e) {
            Log::warning('GoogleDriveService: Failed to resolve Drive URL.', [
                'path' => $path,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }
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

<?php

namespace App\Services;

use App\Models\Setting;
use App\Models\Submission;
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
     * Build direct Google Drive file links for a submission's eager-loaded file values.
     *
     * @return array<int, array{id: int, label: string, name: string, status: string, url: string, is_direct: bool}>
     */
    public function extractFileLinks(Submission $submission): array
    {
        if (! $submission->relationLoaded('values')) {
            return [];
        }

        $links = [];
        foreach ($submission->values as $val) {
            if ($val->field?->type !== 'file') {
                continue;
            }

            $info = $this->parseStoredFileValue($val->value);
            if ($info['status'] === 'empty') {
                continue;
            }

            $links[] = [
                'id' => $val->id,
                'label' => $val->field->label ?? 'File',
                'name' => $info['original_name'] ?: 'Attached File',
                'status' => $info['status'],
                'url' => $info['google_url'] ?: route('submissions.view', [$submission->id, $val->id]),
                'is_direct' => ! empty($info['google_url']),
            ];
        }

        return $links;
    }

    /**
     * Create an authenticated Google Drive API client using stored settings.
     *
     * @return array{service: Drive, folder_id: ?string}|null
     */
    public function createDriveService(): ?array
    {
        $settings = Setting::whereIn('key', [
            'google_client_id',
            'google_client_secret',
            'google_refresh_token',
            'google_folder_id',
        ])->pluck('value', 'key');

        $clientId = $settings['google_client_id'] ?? config('filesystems.disks.google.clientId');
        $rawSecret = $settings['google_client_secret'] ?? config('filesystems.disks.google.clientSecret');
        $rawToken = $settings['google_refresh_token'] ?? config('filesystems.disks.google.refreshToken');
        $folderId = $settings['google_folder_id'] ?? config('filesystems.disks.google.folderId');

        if (! $clientId || ! $rawSecret || ! $rawToken) {
            return null;
        }

        try {
            $secret = \Illuminate\Support\Facades\Crypt::decryptString($rawSecret);
        } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
            $secret = $rawSecret;
        }

        try {
            $token = \Illuminate\Support\Facades\Crypt::decryptString($rawToken);
        } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
            $token = $rawToken;
        }

        $client = new Client;
        $client->setClientId($clientId);
        $client->setClientSecret($secret);
        $client->refreshToken($token);

        return [
            'service' => new Drive($client),
            'folder_id' => $folderId ?: null,
        ];
    }

    /**
     * Batch-resolve and persist direct Google Drive URLs for legacy submission values.
     *
     * @return array{total_candidates: int, indexed_drive_files: int, updated: int, skipped: int, not_found: int}
     */
    public function backfillMissingLinks(bool $dryRun = false): array
    {
        $driveCtx = $this->createDriveService();
        if (! $driveCtx) {
            throw new \RuntimeException('Google Drive credentials are not configured.');
        }

        /** @var Drive $service */
        $service = $driveCtx['service'];
        $rootFolderId = $driveCtx['folder_id'];

        // Locate the "documents" folder under configured root folder (or anywhere if root is unset)
        $folderQuery = "mimeType = 'application/vnd.google-apps.folder' and name = 'documents' and trashed = false";
        if ($rootFolderId) {
            $folderQuery .= " and '{$rootFolderId}' in parents";
        }

        $folderResult = $service->files->listFiles([
            'q' => $folderQuery,
            'fields' => 'files(id, name)',
            'pageSize' => 10,
            'supportsAllDrives' => true,
            'includeItemsFromAllDrives' => true,
        ]);

        $folderFiles = $folderResult->getFiles();
        $docsFolderId = ! empty($folderFiles) ? $folderFiles[0]->getId() : $rootFolderId;

        // Index all files inside the documents folder in batches of 1000
        $fileMap = [];
        $pageToken = null;
        do {
            $listQuery = 'trashed = false';
            if ($docsFolderId) {
                $listQuery .= " and '{$docsFolderId}' in parents";
            }

            $params = [
                'q' => $listQuery,
                'fields' => 'nextPageToken, files(id, name)',
                'pageSize' => 1000,
                'supportsAllDrives' => true,
                'includeItemsFromAllDrives' => true,
            ];
            if ($pageToken) {
                $params['pageToken'] = $pageToken;
            }

            $response = $service->files->listFiles($params);
            foreach ($response->getFiles() as $file) {
                $fileMap[$file->getName()] = $file->getId();
            }
            $pageToken = $response->getNextPageToken();
        } while ($pageToken);

        $totalCandidates = 0;
        $updated = 0;
        $skipped = 0;
        $notFound = 0;

        \App\Models\SubmissionValue::query()
            ->whereHas('field', fn ($q) => $q->where('type', 'file'))
            ->whereNotNull('value')
            ->where('value', '!=', '')
            ->chunkById(200, function ($values) use (&$totalCandidates, &$updated, &$skipped, &$notFound, $fileMap, $dryRun) {
                foreach ($values as $val) {
                    $info = $this->parseStoredFileValue($val->value);

                    if (! empty($info['google_url']) || in_array($info['status'], ['uploading', 'failed', 'empty'], true)) {
                        $skipped++;
                        continue;
                    }

                    $path = $info['path'];
                    if (! $path) {
                        $skipped++;
                        continue;
                    }

                    $totalCandidates++;
                    $basename = basename($path);
                    $fileId = $fileMap[$basename] ?? null;

                    if (! $fileId) {
                        $notFound++;
                        continue;
                    }

                    if (! $dryRun) {
                        $val->update([
                            'value' => json_encode([
                                'status' => 'uploaded',
                                'path' => $path,
                                'original_name' => $info['original_name'] ?: $basename,
                                'google_file_id' => $fileId,
                                'google_url' => $this->buildViewUrl($fileId),
                            ]),
                        ]);
                    }

                    $updated++;
                }
            });

        return [
            'total_candidates' => $totalCandidates,
            'indexed_drive_files' => count($fileMap),
            'updated' => $updated,
            'skipped' => $skipped,
            'not_found' => $notFound,
        ];
    }

    /**
     * Get the Google Drive storage quota.
     *
     * @return array|null
     */
    public function getQuota(): ?array
    {
        try {
            $driveCtx = $this->createDriveService();
            if (! $driveCtx) {
                return null;
            }

            /** @var Drive $service */
            $service = $driveCtx['service'];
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

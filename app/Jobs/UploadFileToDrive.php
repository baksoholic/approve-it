<?php

namespace App\Jobs;

use App\Models\SubmissionValue;
use App\Services\GoogleDriveService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class UploadFileToDrive implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Number of times the job may be attempted.
     */
    public int $tries = 3;

    /**
     * Backoff strategy in seconds (exponential).
     */
    public array $backoff = [30, 60, 120];

    /**
     * Timeout in seconds.
     */
    public int $timeout = 120;

    /**
     * The submission value ID (not the model, to avoid serialization issues).
     */
    protected int $submissionValueId;

    protected string $localPath;

    protected string $originalName;

    /**
     * Create a new job instance.
     *
     * @param  int  $submissionValueId  The ID of the SubmissionValue (not the model)
     * @param  string  $localPath  Path to the local temp file
     * @param  string  $originalName  Original filename for Google Drive
     */
    public function __construct(int $submissionValueId, string $localPath, string $originalName)
    {
        $this->submissionValueId = $submissionValueId;
        $this->localPath = $localPath;
        $this->originalName = $originalName;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // Load the model fresh from database (after transaction is committed)
        $submissionValue = SubmissionValue::find($this->submissionValueId);

        if (! $submissionValue) {
            Log::error('UploadFileToDrive: SubmissionValue not found', [
                'submission_value_id' => $this->submissionValueId,
                'original_name' => $this->originalName,
            ]);

            // Don't retry - record doesn't exist
            return;
        }

        Log::info('UploadFileToDrive Job Started', [
            'submission_value_id' => $submissionValue->id,
            'submission_id' => $submissionValue->submission_id,
            'original_name' => $this->originalName,
            'local_path' => $this->localPath,
            'attempt' => $this->attempts(),
        ]);

        // CRITICAL: Clear cache and reload Google Drive credentials from database
        // This ensures we use the LATEST credentials, not cached ones from worker boot
        Cache::forget('google_drive_settings');
        $this->reloadDriveConfig();

        // Check if local file exists
        if (! Storage::disk('local')->exists($this->localPath)) {
            Log::error('UploadFileToDrive: Local file not found', [
                'submission_value_id' => $submissionValue->id,
                'local_path' => $this->localPath,
            ]);

            throw new \Exception("Local file not found: {$this->localPath}");
        }

        $localFullPath = Storage::disk('local')->path($this->localPath);

        // Verify file is readable
        if (! is_readable($localFullPath)) {
            Log::error('UploadFileToDrive: Local file not readable', [
                'submission_value_id' => $submissionValue->id,
                'local_path' => $this->localPath,
                'full_path' => $localFullPath,
            ]);

            throw new \Exception("Local file not readable: {$this->localPath}");
        }

        try {
            // Sanitize filename before upload - replace chars that Google Drive may alter
            $sanitizedName = str_replace(['@', '#', '%', '&', '*', '!', '?', '<', '>', '|', '"', "'"], '_', $this->originalName);
            $sanitizedName = preg_replace('/_+/', '_', $sanitizedName);

            // Upload to Google Drive using Streaming (putFile/putFileAs)
            // This efficiently streams content without loading fully into RAM
            Storage::disk('google')->putFileAs('documents', new \Illuminate\Http\File($localFullPath), $sanitizedName);

            $googlePath = 'documents/'.$sanitizedName;
            $existingMeta = json_decode($submissionValue->value ?? '', true);
            $displayOriginalName = is_array($existingMeta) && ! empty($existingMeta['original_name'])
                ? $existingMeta['original_name']
                : $this->originalName;

            $driveInfo = app(GoogleDriveService::class)->resolveDriveInfo($googlePath);

            Log::info('UploadFileToDrive: Upload successful', [
                'submission_value_id' => $submissionValue->id,
                'original_name' => $this->originalName,
                'sanitized_name' => $sanitizedName,
                'google_file_id' => $driveInfo['google_file_id'] ?? null,
            ]);

            $storedPayload = [
                'status' => 'uploaded',
                'path' => $googlePath,
                'original_name' => $displayOriginalName,
            ];

            if ($driveInfo) {
                $storedPayload['google_file_id'] = $driveInfo['google_file_id'];
                $storedPayload['google_url'] = $driveInfo['google_url'];
            }

            // Update Submission Value with structured metadata including direct Google Drive link
            $submissionValue->update([
                'value' => json_encode($storedPayload),
            ]);

            // Cleanup local file
            Storage::disk('local')->delete($this->localPath);

            Log::info('UploadFileToDrive: Cleanup successful', [
                'submission_value_id' => $submissionValue->id,
                'local_path' => $this->localPath,
            ]);
        } catch (\Exception $e) {
            Log::error('UploadFileToDrive: Upload failed', [
                'submission_value_id' => $submissionValue->id,
                'original_name' => $this->originalName,
                'error' => $e->getMessage(),
                'attempt' => $this->attempts(),
            ]);

            throw $e;
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error('UploadFileToDrive Job Failed', [
            'submission_value_id' => $this->submissionValueId,
            'original_name' => $this->originalName,
            'local_path' => $this->localPath,
            'error' => $exception->getMessage(),
            'attempts' => $this->attempts(),
        ]);

        // Cleanup local temp file if it exists
        if ($this->localPath && Storage::disk('local')->exists($this->localPath)) {
            try {
                Storage::disk('local')->delete($this->localPath);
                Log::info('UploadFileToDrive: Cleaned up temp file after failure', [
                    'local_path' => $this->localPath,
                ]);
            } catch (\Exception $e) {
                Log::warning('UploadFileToDrive: Failed to cleanup temp file', [
                    'local_path' => $this->localPath,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Update submission value to indicate failure
        $submissionValue = SubmissionValue::find($this->submissionValueId);
        if ($submissionValue) {
            try {
                $submissionValue->update([
                    'value' => json_encode([
                        'status' => 'failed',
                        'original_name' => $this->originalName,
                        'error' => 'Upload failed after '.$this->attempts().' attempts. Please resubmit the file.',
                    ]),
                ]);
            } catch (\Exception $e) {
                Log::error('UploadFileToDrive: Failed to update submission value status', [
                    'submission_value_id' => $this->submissionValueId,
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    /**
     * Reload Google Drive configuration from database
     */
    private function reloadDriveConfig(): void
    {
        try {
            // Cache the settings for 10 minutes to avoid redundant DB queries per job
            $settings = Cache::remember('google_drive_settings', 600, function () {
                return \App\Models\Setting::all()->pluck('value', 'key');
            });

            if (isset($settings['google_client_id'])) {
                config(['filesystems.disks.google.clientId' => $settings['google_client_id']]);
            }

            if (isset($settings['google_client_secret'])) {
                try {
                    $secret = Crypt::decryptString($settings['google_client_secret']);
                } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                    Log::warning('UploadFileToDrive: Failed to decrypt client secret, using raw value.', ['error' => $e->getMessage()]);
                    $secret = $settings['google_client_secret'];
                }
                config(['filesystems.disks.google.clientSecret' => $secret]);
            }

            if (isset($settings['google_refresh_token'])) {
                try {
                    $token = Crypt::decryptString($settings['google_refresh_token']);
                } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                    Log::warning('UploadFileToDrive: Failed to decrypt refresh token, using raw value.', ['error' => $e->getMessage()]);
                    $token = $settings['google_refresh_token'];
                }
                config(['filesystems.disks.google.refreshToken' => $token]);
            }

            if (isset($settings['google_folder_id'])) {
                config(['filesystems.disks.google.folderId' => $settings['google_folder_id']]);
            }

            // Force Storage to forget the cached 'google' disk instance
            Storage::forgetDisk('google');
        } catch (\Exception $e) {
            // If settings can't be loaded, fail the job
            Log::error('UploadFileToDrive: Failed to reload drive config.', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            throw $e;
        }
    }
}

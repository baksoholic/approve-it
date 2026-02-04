<?php

namespace App\Jobs;

use App\Models\SubmissionValue;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class UploadFileToDrive implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $submissionValue;
    protected $localPath;
    protected $originalName;

    /**
     * Create a new job instance.
     */
    public function __construct(SubmissionValue $submissionValue, string $localPath, string $originalName)
    {
        $this->submissionValue = $submissionValue;
        $this->localPath = $localPath;
        $this->originalName = $originalName;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // CRITICAL: Reload Google Drive credentials from database
        // This ensures we use the LATEST credentials, not cached ones from worker boot
        $this->reloadDriveConfig();

        if (Storage::disk('local')->exists($this->localPath)) {
            $content = Storage::disk('local')->get($this->localPath);
            $googlePath = 'documents/' . $this->originalName;

            // Upload to Google Drive
            Storage::disk('google')->put($googlePath, $content);

            // Update Submission Value with the final path
            $this->submissionValue->update([
                'value' => $googlePath
            ]);

            // Cleanup local file
            Storage::disk('local')->delete($this->localPath);
        }
    }

    /**
     * Reload Google Drive configuration from database
     */
    private function reloadDriveConfig(): void
    {
        try {
            $settings = \App\Models\Setting::all()->pluck('value', 'key');

            if (isset($settings['google_client_id'])) {
                config(['filesystems.disks.google.clientId' => $settings['google_client_id']]);
            }

            if (isset($settings['google_client_secret'])) {
                try {
                    $secret = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_client_secret']);
                } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                    $secret = $settings['google_client_secret'];
                }
                config(['filesystems.disks.google.clientSecret' => $secret]);
            }

            if (isset($settings['google_refresh_token'])) {
                try {
                    $token = \Illuminate\Support\Facades\Crypt::decryptString($settings['google_refresh_token']);
                } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
                    $token = $settings['google_refresh_token'];
                }
                config(['filesystems.disks.google.refreshToken' => $token]);
            }

            if (isset($settings['google_folder_id'])) {
                config(['filesystems.disks.google.folderId' => $settings['google_folder_id']]);
            }

            // Force Storage to forget the cached 'google' disk instance
            \Illuminate\Support\Facades\Storage::forgetDisk('google');
        } catch (\Exception $e) {
            // If settings can't be loaded, fail the job
            throw $e;
        }
    }

}

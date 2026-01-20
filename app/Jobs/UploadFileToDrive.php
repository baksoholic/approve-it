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
}

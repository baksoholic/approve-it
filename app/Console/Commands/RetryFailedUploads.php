<?php

namespace App\Console\Commands;

use App\Jobs\UploadFileToDrive;
use App\Models\SubmissionValue;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class RetryFailedUploads extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'uploads:retry-failed 
                            {--id= : Specific submission value ID to retry}
                            {--all : Retry all failed uploads that have local files}
                            {--dry-run : Show what would be retried without actually retrying}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Retry failed file uploads that still have local temp files';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $specificId = $this->option('id');
        $all = $this->option('all');
        $dryRun = $this->option('dry-run');

        if (! $specificId && ! $all) {
            $this->error('Please specify --id=<ID> or --all');

            return Command::FAILURE;
        }

        Log::info('RetryFailedUploads: Starting retry process', [
            'specific_id' => $specificId,
            'all' => $all,
            'dry_run' => $dryRun,
        ]);

        try {
            // Build query
            $query = SubmissionValue::query()
                ->whereRaw("JSON_VALID(value) AND JSON_EXTRACT(value, '$.status') = 'failed'");

            if ($specificId) {
                $query->where('id', $specificId);
            }

            $failedUploads = $query->get();

            if ($failedUploads->isEmpty()) {
                $this->info('No failed uploads found.');
                Log::info('RetryFailedUploads: No failed uploads found');

                return Command::SUCCESS;
            }

            $this->info("Found {$failedUploads->count()} failed upload(s).");
            Log::info('RetryFailedUploads: Found failed uploads', [
                'count' => $failedUploads->count(),
            ]);

            if ($dryRun) {
                $this->warn('DRY RUN - No changes will be made.');
            }

            $retryCount = 0;
            $skipCount = 0;
            $errorCount = 0;
            $table = [];

            foreach ($failedUploads as $value) {
                $data = json_decode($value->value, true);
                $localPath = $data['local_path'] ?? null;
                $originalName = $data['original_name'] ?? 'unknown';
                $hasLocalFile = $localPath && Storage::disk('local')->exists($localPath);

                $table[] = [
                    'ID' => $value->id,
                    'Submission' => $value->submission_id,
                    'Original Name' => $originalName,
                    'Has Local File' => $hasLocalFile ? 'Yes' : 'No',
                    'Action' => $hasLocalFile ? 'Will Retry' : 'Skip (no file)',
                ];

                if (! $dryRun && $hasLocalFile) {
                    try {
                        // Reset status to uploading
                        $value->update([
                            'value' => json_encode([
                                'status' => 'uploading',
                                'original_name' => $originalName,
                                'local_path' => $localPath,
                                'retry_at' => now()->toIso8601String(),
                            ]),
                        ]);

                        // Generate safe name for retry
                        $extension = pathinfo($originalName, PATHINFO_EXTENSION);
                        $nameWithoutExt = pathinfo($originalName, PATHINFO_FILENAME);
                        $nameWithoutExt = str_replace(['/', '\\', ' '], ['', '', '-'], $nameWithoutExt);
                        $uniqueId = strtoupper(\Illuminate\Support\Str::random(6));
                        $safeName = $nameWithoutExt.'-'.$uniqueId.'.'.$extension;

                        // Dispatch new job
                        UploadFileToDrive::dispatch($value->id, $localPath, $safeName)
                            ->onQueue('file-uploads')
                            ->delay(now()->addSeconds(5));

                        $retryCount++;
                        $this->line("  Dispatched retry job for ID: {$value->id}");
                        Log::info('RetryFailedUploads: Dispatched retry job', [
                            'submission_value_id' => $value->id,
                            'submission_id' => $value->submission_id,
                            'original_name' => $originalName,
                            'safe_name' => $safeName,
                        ]);
                    } catch (\Exception $e) {
                        $errorCount++;
                        $this->error("  Failed to retry ID {$value->id}: {$e->getMessage()}");
                        Log::error('RetryFailedUploads: Failed to dispatch retry job', [
                            'submission_value_id' => $value->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                } elseif (! $hasLocalFile) {
                    $skipCount++;
                    Log::info('RetryFailedUploads: Skipped (no local file)', [
                        'submission_value_id' => $value->id,
                        'local_path' => $localPath,
                    ]);
                }
            }

            $this->table(['ID', 'Submission', 'Original Name', 'Has Local File', 'Action'], $table);

            if (! $dryRun) {
                $this->info("Retried: {$retryCount}, Skipped (no local file): {$skipCount}, Errors: {$errorCount}");
                Log::info('RetryFailedUploads: Retry process completed', [
                    'retried_count' => $retryCount,
                    'skipped_count' => $skipCount,
                    'error_count' => $errorCount,
                ]);
            }

            return $errorCount > 0 ? Command::FAILURE : Command::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Command failed: {$e->getMessage()}");
            Log::error('RetryFailedUploads: Command failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return Command::FAILURE;
        }
    }
}

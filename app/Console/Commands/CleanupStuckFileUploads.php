<?php

namespace App\Console\Commands;

use App\Models\SubmissionValue;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CleanupStuckFileUploads extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'uploads:cleanup-stuck 
                            {--hours=24 : Hours threshold for stuck uploads}
                            {--dry-run : Show what would be cleaned without actually cleaning}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Cleanup file uploads stuck in "uploading" status';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $hours = (int) $this->option('hours');
        $dryRun = $this->option('dry-run');

        $this->info("Looking for uploads stuck for more than {$hours} hours...");
        Log::info('CleanupStuckFileUploads: Starting cleanup', [
            'hours_threshold' => $hours,
            'dry_run' => $dryRun,
        ]);

        try {
            // Find stuck uploads
            $stuckUploads = SubmissionValue::where('updated_at', '<', now()->subHours($hours))
                ->whereRaw("JSON_VALID(value) AND JSON_EXTRACT(value, '$.status') = 'uploading'")
                ->get();

            if ($stuckUploads->isEmpty()) {
                $this->info('No stuck uploads found.');
                Log::info('CleanupStuckFileUploads: No stuck uploads found');

                return Command::SUCCESS;
            }

            $this->info("Found {$stuckUploads->count()} stuck upload(s).");
            Log::info('CleanupStuckFileUploads: Found stuck uploads', [
                'count' => $stuckUploads->count(),
            ]);

            if ($dryRun) {
                $this->warn('DRY RUN - No changes will be made.');
            }

            $table = [];
            $cleanedCount = 0;
            $errorCount = 0;

            foreach ($stuckUploads as $value) {
                $data = json_decode($value->value, true);
                $localPath = $data['local_path'] ?? null;

                $table[] = [
                    'ID' => $value->id,
                    'Submission' => $value->submission_id,
                    'Original Name' => $data['original_name'] ?? 'N/A',
                    'Local Path' => $localPath ?? 'N/A',
                    'Updated At' => $value->updated_at->diffForHumans(),
                ];

                if (! $dryRun) {
                    try {
                        // Cleanup local temp file if exists
                        if ($localPath && Storage::disk('local')->exists($localPath)) {
                            Storage::disk('local')->delete($localPath);
                            $this->line("  Deleted temp file: {$localPath}");
                            Log::info('CleanupStuckFileUploads: Deleted temp file', [
                                'submission_value_id' => $value->id,
                                'local_path' => $localPath,
                            ]);
                        }

                        // Update status to failed
                        $value->update([
                            'value' => json_encode([
                                'status' => 'failed',
                                'original_name' => $data['original_name'] ?? 'unknown',
                                'error' => "Upload stuck for more than {$hours} hours and was cleaned up.",
                                'cleaned_at' => now()->toIso8601String(),
                            ]),
                        ]);

                        Log::info('CleanupStuckFileUploads: Marked upload as failed', [
                            'submission_value_id' => $value->id,
                            'submission_id' => $value->submission_id,
                            'original_name' => $data['original_name'] ?? 'unknown',
                        ]);

                        $cleanedCount++;
                    } catch (\Exception $e) {
                        $errorCount++;
                        $this->error("  Failed to cleanup ID {$value->id}: {$e->getMessage()}");
                        Log::error('CleanupStuckFileUploads: Failed to cleanup upload', [
                            'submission_value_id' => $value->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }
            }

            $this->table(['ID', 'Submission', 'Original Name', 'Local Path', 'Updated At'], $table);

            if (! $dryRun) {
                $this->info("Cleaned up: {$cleanedCount}, Errors: {$errorCount}");
                Log::info('CleanupStuckFileUploads: Cleanup completed', [
                    'cleaned_count' => $cleanedCount,
                    'error_count' => $errorCount,
                ]);
            }

            return $errorCount > 0 ? Command::FAILURE : Command::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Command failed: {$e->getMessage()}");
            Log::error('CleanupStuckFileUploads: Command failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return Command::FAILURE;
        }
    }
}

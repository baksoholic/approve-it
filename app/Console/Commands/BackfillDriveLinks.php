<?php

namespace App\Console\Commands;

use App\Services\GoogleDriveService;
use Illuminate\Console\Command;

class BackfillDriveLinks extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'uploads:backfill-drive-links {--dry-run : Preview how many records would be updated without modifying the database}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Batch-index Google Drive files and store direct google_url links on legacy submission values';

    /**
     * Execute the console command.
     */
    public function handle(GoogleDriveService $googleDriveService): int
    {
        $dryRun = (bool) $this->option('dry-run');
        if ($dryRun) {
            $this->warn('DRY RUN - No database records will be modified.');
        }

        $this->info('Indexing files from Google Drive and matching submission values...');

        try {
            $result = $googleDriveService->backfillMissingLinks($dryRun);
        } catch (\Throwable $e) {
            $this->error('Backfill failed: '.$e->getMessage());

            return Command::FAILURE;
        }

        $this->table(
            ['Metric', 'Count'],
            [
                ['Indexed Google Drive Files', $result['indexed_drive_files']],
                ['Legacy Candidates Checked', $result['total_candidates']],
                ['Updated with Direct URL', $result['updated']],
                ['Already Had URL / Skipped', $result['skipped']],
                ['Not Found in Drive Folder', $result['not_found']],
            ]
        );

        return Command::SUCCESS;
    }
}

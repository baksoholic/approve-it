<?php

namespace App\Console\Commands;

use App\Models\Submission;
use App\Notifications\NewSubmissionCreated;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

class NotifyMissingParallelApprovers extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'submissions:notify-parallel-approvers 
                            {--dry-run : Show what would be done without actually sending notifications}
                            {--submission-id= : Only process a specific submission ID}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send notifications to all pending approvers for parallel approval submissions (fix for missing notifications)';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun = $this->option('dry-run');
        $specificSubmissionId = $this->option('submission-id');

        if ($dryRun) {
            $this->info('🔍 DRY RUN MODE - No notifications will be sent');
            $this->newLine();
        }

        // Find all pending submissions with parallel approval type
        $query = Submission::query()
            ->where('status', 'pending')
            ->whereHas('form', function ($q) {
                $q->where('approval_type', 'parallel');
            })
            ->with(['form', 'approvals.user', 'user']);

        if ($specificSubmissionId) {
            $query->where('id', $specificSubmissionId);
        }

        $submissions = $query->get();

        if ($submissions->isEmpty()) {
            $this->info('✅ No pending parallel submissions found.');

            return self::SUCCESS;
        }

        $this->info("Found {$submissions->count()} pending parallel submission(s)");
        $this->newLine();

        $totalNotified = 0;

        foreach ($submissions as $submission) {
            $this->info("📋 Submission #{$submission->id}: {$submission->subject}");
            $this->info("   Form: {$submission->form->name}");
            $this->info("   Submitter: {$submission->user->name}");

            // Get all pending approvals for this submission
            $pendingApprovals = $submission->approvals()
                ->where('status', 'pending')
                ->with('user')
                ->get();

            if ($pendingApprovals->isEmpty()) {
                $this->warn('   ⚠️  No pending approvals found');
                $this->newLine();

                continue;
            }

            $approversToNotify = [];
            foreach ($pendingApprovals as $approval) {
                $approversToNotify[] = $approval->user;
                $this->line("   → Will notify: {$approval->user->name} ({$approval->user->email}) [Order: {$approval->order}]");
            }

            if (! $dryRun && ! empty($approversToNotify)) {
                // Send notifications
                Notification::send($approversToNotify, new NewSubmissionCreated($submission));
                $this->info('   ✅ Sent notifications to '.count($approversToNotify).' approver(s)');
            }

            $totalNotified += count($approversToNotify);
            $this->newLine();
        }

        $this->newLine();

        if ($dryRun) {
            $this->info("📊 DRY RUN SUMMARY: Would notify {$totalNotified} approver(s) across {$submissions->count()} submission(s)");
            $this->newLine();
            $this->info('Run without --dry-run to actually send notifications:');
            $this->line('   php artisan submissions:notify-parallel-approvers');
        } else {
            $this->info("✅ DONE! Notified {$totalNotified} approver(s) across {$submissions->count()} submission(s)");
        }

        return self::SUCCESS;
    }
}

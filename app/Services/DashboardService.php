<?php

namespace App\Services;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    /**
     * Format duration in seconds into a concise human-readable Indonesian label.
     */
    public function formatDuration(int $seconds): string
    {
        if ($seconds < 60) {
            return $seconds.' dtk';
        }

        $minutes = intdiv($seconds, 60);
        if ($minutes < 60) {
            return $minutes.' mnt';
        }

        $hours = intdiv($minutes, 60);
        $remMinutes = $minutes % 60;
        if ($hours < 24) {
            return $remMinutes > 0 ? "{$hours} jam {$remMinutes} mnt" : "{$hours} jam";
        }

        $days = intdiv($hours, 24);
        $remHours = $hours % 24;

        return $remHours > 0 ? "{$days} hari {$remHours} jam" : "{$days} hari";
    }

    /**
     * Fetch active pending approvals sorted by longest waiting time.
     *
     * @return array{
     *   summary: array{total_active: int, over_24h: int, over_72h: int},
     *   items: array<int, array<string, mixed>>
     * }
     */
    public function getOverdueApprovals(User $viewer, bool $isGlobal, int $limit = 15): array
    {
        $query = DB::table('submission_approvals as sa')
            ->join('submissions as s', 's.id', '=', 'sa.submission_id')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->join('users as approver', 'approver.id', '=', 'sa.user_id')
            ->join('users as submitter', 'submitter.id', '=', 's.user_id')
            ->where('s.status', 'pending')
            ->where('sa.status', 'pending')
            ->where(function ($q) {
                $q->where('f.approval_type', 'parallel')
                    ->orWhere(function ($q2) {
                        $q2->where('f.approval_type', 'sequential')
                            ->whereColumn('s.current_step', 'sa.order');
                    });
            });

        if (! $isGlobal) {
            $query->where(function ($q) use ($viewer) {
                $q->where('sa.user_id', $viewer->id)
                    ->orWhere('s.user_id', $viewer->id);
            });
        }

        $rows = $query->select([
            'sa.id',
            'sa.submission_id',
            'sa.user_id as approver_id',
            'sa.order',
            'sa.updated_at as approval_updated_at',
            's.subject',
            's.user_id as submitter_id',
            's.created_at as submission_created_at',
            'f.name as form_name',
            'f.approval_type',
            'approver.name as approver_name',
            'approver.avatar as approver_avatar',
            'submitter.name as submitter_name',
        ])->get();

        if ($rows->isEmpty()) {
            return [
                'summary' => [
                    'total_active' => 0,
                    'over_24h' => 0,
                    'over_72h' => 0,
                ],
                'items' => [],
            ];
        }

        // Fetch previous approved steps for sequential submissions > step 1 in one query
        $sequentialSubIds = $rows
            ->filter(fn ($r) => $r->approval_type === 'sequential' && (int) $r->order > 1)
            ->pluck('submission_id')
            ->unique()
            ->values();

        $prevStepCompletion = [];
        if ($sequentialSubIds->isNotEmpty()) {
            $prevRows = DB::table('submission_approvals')
                ->whereIn('submission_id', $sequentialSubIds)
                ->where('status', 'approved')
                ->select(['submission_id', 'order', 'updated_at'])
                ->get();

            foreach ($prevRows as $prev) {
                $prevStepCompletion[$prev->submission_id][(int) $prev->order] = $prev->updated_at;
            }
        }

        $now = now();
        $over24h = 0;
        $over72h = 0;

        $mapped = $rows->map(function ($row) use ($prevStepCompletion, $now, &$over24h, &$over72h) {
            $waitingSince = $row->approval_updated_at
                ? Carbon::parse($row->approval_updated_at)
                : Carbon::parse($row->submission_created_at);

            if ($row->approval_type === 'sequential' && (int) $row->order > 1) {
                $earlierSteps = $prevStepCompletion[$row->submission_id] ?? [];
                $maxPrevAt = null;
                foreach ($earlierSteps as $stepOrder => $stepUpdatedAt) {
                    if ($stepOrder < (int) $row->order && $stepUpdatedAt) {
                        $parsed = Carbon::parse($stepUpdatedAt);
                        if (! $maxPrevAt || $parsed->gt($maxPrevAt)) {
                            $maxPrevAt = $parsed;
                        }
                    }
                }

                if ($maxPrevAt && $maxPrevAt->gt($waitingSince)) {
                    $waitingSince = $maxPrevAt;
                }
            }

            $waitingSeconds = max(0, (int) $waitingSince->diffInSeconds($now, false));
            $waitingHours = round($waitingSeconds / 3600, 1);

            if ($waitingSeconds >= 86400) {
                $over24h++;
            }
            if ($waitingSeconds >= 259200) {
                $over72h++;
            }

            return [
                'id' => (int) $row->id,
                'submission_id' => (int) $row->submission_id,
                'subject' => $row->subject ?: 'No Subject',
                'form_name' => $row->form_name,
                'approval_type' => $row->approval_type,
                'step_order' => (int) $row->order,
                'approver_id' => (int) $row->approver_id,
                'approver_name' => $row->approver_name,
                'approver_avatar' => $row->approver_avatar,
                'submitter_id' => (int) $row->submitter_id,
                'submitter_name' => $row->submitter_name,
                'is_mine_to_approve' => (int) $row->approver_id,
                'waiting_since' => $waitingSince->toIso8601String(),
                'waiting_seconds' => $waitingSeconds,
                'waiting_hours' => $waitingHours,
                'waiting_human' => $this->formatDuration($waitingSeconds),
            ];
        })
            ->sortByDesc('waiting_seconds')
            ->values();

        return [
            'summary' => [
                'total_active' => $mapped->count(),
                'over_24h' => $over24h,
                'over_72h' => $over72h,
            ],
            'items' => $mapped->take($limit)->all(),
        ];
    }

    /**
     * Compute average approval turnaround time per approver official.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getApproverAverageTimes(?int $onlyUserId = null): array
    {
        $rows = DB::table('submission_approvals as sa')
            ->join('submissions as s', 's.id', '=', 'sa.submission_id')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->join('users as u', 'u.id', '=', 'sa.user_id')
            ->select([
                'sa.submission_id',
                'sa.user_id',
                'sa.order',
                'sa.status',
                'sa.updated_at as approval_updated_at',
                's.status as submission_status',
                's.current_step',
                's.created_at as submission_created_at',
                'f.approval_type',
                'u.name as user_name',
                'u.email as user_email',
                'u.avatar as user_avatar',
            ])
            ->get();

        if ($rows->isEmpty()) {
            return [];
        }

        // Index approved step completion timestamps per submission for sequential handoff calculation
        $approvedBySubmission = [];
        foreach ($rows as $row) {
            if ($row->status === 'approved' && $row->approval_updated_at) {
                $approvedBySubmission[$row->submission_id][(int) $row->order] = $row->approval_updated_at;
            }
        }

        $stats = [];

        foreach ($rows as $row) {
            if ($onlyUserId !== null && (int) $row->user_id !== $onlyUserId) {
                continue;
            }

            $uid = (int) $row->user_id;
            if (! isset($stats[$uid])) {
                $stats[$uid] = [
                    'user_id' => $uid,
                    'name' => $row->user_name,
                    'email' => $row->user_email,
                    'avatar' => $row->user_avatar,
                    'total_processed' => 0,
                    'approved_count' => 0,
                    'rejected_count' => 0,
                    'returned_count' => 0,
                    'pending_count' => 0,
                    'total_seconds' => 0,
                    'min_seconds' => null,
                    'max_seconds' => 0,
                ];
            }

            // Count active pending approvals
            if ($row->status === 'pending') {
                $isActivePending = $row->submission_status === 'pending' && (
                    $row->approval_type === 'parallel' ||
                    ($row->approval_type === 'sequential' && (int) $row->current_step === (int) $row->order)
                );

                if ($isActivePending) {
                    $stats[$uid]['pending_count']++;
                }

                continue;
            }

            if (! in_array($row->status, ['approved', 'rejected', 'returned'], true) || ! $row->approval_updated_at) {
                continue;
            }

            $completedAt = Carbon::parse($row->approval_updated_at);
            $startedAt = Carbon::parse($row->submission_created_at);

            if ($row->approval_type === 'sequential' && (int) $row->order > 1) {
                $prevSteps = $approvedBySubmission[$row->submission_id] ?? [];
                $latestPrev = null;
                foreach ($prevSteps as $stepOrder => $stepTime) {
                    if ($stepOrder < (int) $row->order && $stepTime) {
                        $parsed = Carbon::parse($stepTime);
                        if ($parsed->lte($completedAt) && (! $latestPrev || $parsed->gt($latestPrev))) {
                            $latestPrev = $parsed;
                        }
                    }
                }
                if ($latestPrev) {
                    $startedAt = $latestPrev;
                }
            }

            $durationSeconds = max(0, (int) $startedAt->diffInSeconds($completedAt, false));

            $stats[$uid]['total_processed']++;
            $stats[$uid][$row->status.'_count']++;
            $stats[$uid]['total_seconds'] += $durationSeconds;
            $stats[$uid]['min_seconds'] = $stats[$uid]['min_seconds'] === null
                ? $durationSeconds
                : min($stats[$uid]['min_seconds'], $durationSeconds);
            $stats[$uid]['max_seconds'] = max($stats[$uid]['max_seconds'], $durationSeconds);
        }

        return collect($stats)
            ->filter(fn ($item) => $item['total_processed'] > 0 || $item['pending_count'] > 0)
            ->map(function ($item) {
                $avgSeconds = $item['total_processed'] > 0
                    ? (int) round($item['total_seconds'] / $item['total_processed'])
                    : 0;

                return [
                    'user_id' => $item['user_id'],
                    'name' => $item['name'],
                    'email' => $item['email'],
                    'avatar' => $item['avatar'],
                    'total_processed' => $item['total_processed'],
                    'approved_count' => $item['approved_count'],
                    'rejected_count' => $item['rejected_count'],
                    'returned_count' => $item['returned_count'],
                    'pending_count' => $item['pending_count'],
                    'avg_seconds' => $avgSeconds,
                    'avg_human' => $item['total_processed'] > 0 ? $this->formatDuration($avgSeconds) : '-',
                    'fastest_human' => $item['min_seconds'] !== null ? $this->formatDuration($item['min_seconds']) : '-',
                    'slowest_human' => $item['total_processed'] > 0 ? $this->formatDuration($item['max_seconds']) : '-',
                ];
            })
            ->sortByDesc('avg_seconds')
            ->values()
            ->all();
    }
}

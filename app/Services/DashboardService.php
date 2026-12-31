<?php

namespace App\Services;

use App\Models\Setting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class DashboardService
{
    public const EXCLUDED_APPROVERS_SETTING_KEY = 'excluded_approver_metric_ids';

    /**
     * Get list of user IDs excluded from the approver response-time ranking.
     *
     * @return array<int, int>
     */
    public function getExcludedApproverMetricIds(): array
    {
        if (! Schema::hasTable('settings')) {
            return [];
        }

        $raw = Setting::where('key', self::EXCLUDED_APPROVERS_SETTING_KEY)->value('value');
        if (! $raw) {
            return [];
        }

        $decoded = json_decode($raw, true);
        if (! is_array($decoded)) {
            return [];
        }

        return array_values(array_unique(array_map('intval', $decoded)));
    }

    /**
     * Exclude a user from the approver response-time ranking (preserves all user & submission records).
     */
    public function excludeApproverFromMetrics(int $userId): void
    {
        $ids = $this->getExcludedApproverMetricIds();
        if (! in_array($userId, $ids, true)) {
            $ids[] = $userId;
            Setting::updateOrCreate(
                ['key' => self::EXCLUDED_APPROVERS_SETTING_KEY],
                ['value' => json_encode(array_values($ids))]
            );
        }
    }

    /**
     * Restore a previously excluded user back to the approver response-time ranking.
     */
    public function restoreApproverToMetrics(int $userId): void
    {
        $ids = array_values(array_filter(
            $this->getExcludedApproverMetricIds(),
            fn (int $id) => $id !== $userId
        ));

        Setting::updateOrCreate(
            ['key' => self::EXCLUDED_APPROVERS_SETTING_KEY],
            ['value' => json_encode($ids)]
        );
    }

    /**
     * Fetch basic info of excluded approvers for restore controls.
     *
     * @return array<int, array{user_id: int, name: string, email: string}>
     */
    public function getExcludedApproverUsers(): array
    {
        $ids = $this->getExcludedApproverMetricIds();
        if (empty($ids)) {
            return [];
        }

        return User::whereIn('id', $ids)
            ->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(fn (User $u) => [
                'user_id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
            ])
            ->all();
    }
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
        $excludedIds = $onlyUserId === null ? $this->getExcludedApproverMetricIds() : [];

        $rows = DB::table('submission_approvals as sa')
            ->join('submissions as s', 's.id', '=', 'sa.submission_id')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->join('users as u', 'u.id', '=', 'sa.user_id')
            ->select([
                'sa.submission_id',
                'sa.user_id',
                'sa.order',
                'sa.status',
                'sa.note',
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
            if (! empty($excludedIds) && in_array($uid, $excludedIds, true)) {
                continue;
            }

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

            // Exclude approvals that were force-completed by Superadmin so stale replacements don't skew approver metrics
            if (is_string($row->note) && str_starts_with($row->note, '[Diselesaikan oleh Superadmin ')) {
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

    /**
     * Build rich dashboard insights (status breakdown, 7-day trend, top forms, and immediate action items).
     *
     * @return array<string, mixed>
     */
    public function getDashboardInsights(User $viewer, bool $isGlobalViewer, bool $isProcessor): array
    {
        $subBase = DB::table('submissions as s');
        if (! $isGlobalViewer) {
            $subBase->where('s.user_id', $viewer->id);
        }

        // 1. Status & Processing Breakdown
        $countsRow = (clone $subBase)->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN s.status = 'pending' THEN 1 ELSE 0 END) as pending_count,
            SUM(CASE WHEN s.status = 'approved' THEN 1 ELSE 0 END) as approved_count,
            SUM(CASE WHEN s.status = 'returned' THEN 1 ELSE 0 END) as returned_count,
            SUM(CASE WHEN s.status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
            SUM(CASE WHEN s.status = 'approved' AND s.processing_status = 'pending' THEN 1 ELSE 0 END) as processing_pending_count,
            SUM(CASE WHEN s.status = 'approved' AND s.processing_status = 'completed' THEN 1 ELSE 0 END) as processing_completed_count,
            SUM(CASE WHEN s.archived_at IS NOT NULL THEN 1 ELSE 0 END) as archived_count
        ")->first();

        $totalSubs = (int) ($countsRow->total ?? 0);
        $approvedCount = (int) ($countsRow->approved_count ?? 0);
        $rejectedCount = (int) ($countsRow->rejected_count ?? 0);
        $decidedCount = $approvedCount + $rejectedCount;
        $approvalRate = $decidedCount > 0 ? round(($approvedCount / $decidedCount) * 100, 1) : 0.0;

        // 2. 7-Day Submission & Approval Trend (+ Week-over-Week delta)
        $today = Carbon::today();
        $sevenDaysAgo = (clone $today)->subDays(6)->startOfDay();
        $fourteenDaysAgo = (clone $today)->subDays(13)->startOfDay();

        $recentSubmissions = (clone $subBase)
            ->where('s.created_at', '>=', $fourteenDaysAgo)
            ->select(['s.created_at', 's.updated_at', 's.status'])
            ->get();

        $daysMap = [];
        $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        for ($i = 6; $i >= 0; $i--) {
            $d = (clone $today)->subDays($i);
            $key = $d->format('Y-m-d');
            $daysMap[$key] = [
                'date' => $key,
                'label' => $dayNames[$d->dayOfWeek],
                'full_date' => $d->format('d M'),
                'submitted' => 0,
                'approved' => 0,
            ];
        }

        $thisWeekTotal = 0;
        $lastWeekTotal = 0;

        foreach ($recentSubmissions as $sub) {
            $created = Carbon::parse($sub->created_at);
            if ($created->gte($sevenDaysAgo)) {
                $thisWeekTotal++;
                $key = $created->format('Y-m-d');
                if (isset($daysMap[$key])) {
                    $daysMap[$key]['submitted']++;
                }
            } else {
                $lastWeekTotal++;
            }

            if ($sub->status === 'approved' && $sub->updated_at) {
                $updated = Carbon::parse($sub->updated_at);
                $updKey = $updated->format('Y-m-d');
                if (isset($daysMap[$updKey])) {
                    $daysMap[$updKey]['approved']++;
                }
            }
        }

        $growthPct = $lastWeekTotal > 0
            ? round((($thisWeekTotal - $lastWeekTotal) / $lastWeekTotal) * 100, 1)
            : ($thisWeekTotal > 0 ? 100.0 : 0.0);

        // 3. Top Forms (last 30 days)
        $thirtyDaysAgo = now()->subDays(30);
        $topFormsRaw = DB::table('submissions as s')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->where('s.created_at', '>=', $thirtyDaysAgo)
            ->when(! $isGlobalViewer, fn ($q) => $q->where('s.user_id', $viewer->id))
            ->groupBy('f.id', 'f.name')
            ->selectRaw('f.id as form_id, f.name as form_name, COUNT(s.id) as total')
            ->orderByDesc('total')
            ->limit(5)
            ->get();

        $topFormsTotal = max(1, (int) $topFormsRaw->sum('total'));
        $topForms = $topFormsRaw->map(fn ($row) => [
            'form_id' => (int) $row->form_id,
            'form_name' => $row->form_name,
            'count' => (int) $row->total,
            'percentage' => round(((int) $row->total / $topFormsTotal) * 100, 1),
        ])->all();

        // 4. Immediate Action Items for the current user ("Butuh Tindakan Anda")
        $actionItems = collect();

        // 4a. Incoming approvals for viewer
        $pendingApprovals = DB::table('submission_approvals as sa')
            ->join('submissions as s', 's.id', '=', 'sa.submission_id')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->join('users as u', 'u.id', '=', 's.user_id')
            ->where('sa.user_id', $viewer->id)
            ->where('sa.status', 'pending')
            ->where('s.status', 'pending')
            ->where(function ($q) {
                $q->where('f.approval_type', 'parallel')
                    ->orWhere(function ($q2) {
                        $q2->where('f.approval_type', 'sequential')
                            ->whereColumn('s.current_step', 'sa.order');
                    });
            })
            ->select(['s.id as submission_id', 's.subject', 'f.name as form_name', 'u.name as actor_name', 'sa.order', 's.created_at'])
            ->orderBy('s.created_at')
            ->limit(4)
            ->get();

        foreach ($pendingApprovals as $item) {
            $actionItems->push([
                'key' => 'approval-'.$item->submission_id,
                'kind' => 'approval',
                'submission_id' => (int) $item->submission_id,
                'subject' => $item->subject ?: 'No Subject',
                'form_name' => $item->form_name,
                'subtitle' => "Dari {$item->actor_name} • Step {$item->order}",
                'badge' => 'Perlu Approval',
                'url' => route('submissions.show', [$item->submission_id, 'source' => 'approvals']),
            ]);
        }

        // 4b. Post-approval items waiting for processor
        if ($isProcessor) {
            $toProcess = DB::table('submissions as s')
                ->join('forms as f', 'f.id', '=', 's.form_id')
                ->join('users as u', 'u.id', '=', 's.user_id')
                ->where('s.status', 'approved')
                ->where('s.processing_status', 'pending')
                ->where('f.processor_id', $viewer->id)
                ->select(['s.id as submission_id', 's.subject', 'f.name as form_name', 'u.name as actor_name'])
                ->orderBy('s.updated_at')
                ->limit(4)
                ->get();

            foreach ($toProcess as $item) {
                $actionItems->push([
                    'key' => 'process-'.$item->submission_id,
                    'kind' => 'process',
                    'submission_id' => (int) $item->submission_id,
                    'subject' => $item->subject ?: 'No Subject',
                    'form_name' => $item->form_name,
                    'subtitle' => "Pemohon: {$item->actor_name}",
                    'badge' => 'Siap Diproses',
                    'url' => route('submissions.show', [$item->submission_id, 'source' => 'processing']),
                ]);
            }
        }

        // 4c. Returned submissions owned by viewer needing revision
        $returnedMine = DB::table('submissions as s')
            ->join('forms as f', 'f.id', '=', 's.form_id')
            ->where('s.user_id', $viewer->id)
            ->where('s.status', 'returned')
            ->select(['s.id as submission_id', 's.subject', 'f.name as form_name'])
            ->orderByDesc('s.updated_at')
            ->limit(3)
            ->get();

        foreach ($returnedMine as $item) {
            $actionItems->push([
                'key' => 'revision-'.$item->submission_id,
                'kind' => 'revision',
                'submission_id' => (int) $item->submission_id,
                'subject' => $item->subject ?: 'No Subject',
                'form_name' => $item->form_name,
                'subtitle' => 'Dikembalikan untuk diperbaiki',
                'badge' => 'Perlu Revisi',
                'url' => route('submissions.show', [$item->submission_id, 'source' => 'my-submissions']),
            ]);
        }

        return [
            'status_breakdown' => [
                'total' => $totalSubs,
                'pending' => (int) ($countsRow->pending_count ?? 0),
                'approved' => $approvedCount,
                'returned' => (int) ($countsRow->returned_count ?? 0),
                'rejected' => $rejectedCount,
                'processing_pending' => (int) ($countsRow->processing_pending_count ?? 0),
                'processing_completed' => (int) ($countsRow->processing_completed_count ?? 0),
                'archived' => (int) ($countsRow->archived_count ?? 0),
                'approval_rate' => $approvalRate,
            ],
            'weekly_trend' => [
                'days' => array_values($daysMap),
                'this_week_total' => $thisWeekTotal,
                'last_week_total' => $lastWeekTotal,
                'growth_pct' => $growthPct,
            ],
            'top_forms' => $topForms,
            'action_items' => $actionItems->take(6)->values()->all(),
        ];
    }
}

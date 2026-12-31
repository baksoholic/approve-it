<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Models\User; // Import User
use App\Services\DashboardService;
use App\Services\GoogleDriveService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    /**
     * Display the user dashboard with stats and shortcuts.
     */
    public function index(GoogleDriveService $googleDriveService, DashboardService $dashboardService)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        $user->load('role');

        $roleKey = $user->role?->key;
        $isSuperAdmin = $roleKey === 'superadmin';
        $isProcessor = $roleKey === 'processor';
        $isGlobalViewer = in_array($roleKey, ['superadmin', 'archiver'], true);

        $stats = [];
        $activities = [];

        if ($isSuperAdmin) {
            // Super Admin Stats
            $stats = [
                'total_users' => User::count(),
                'total_forms' => Form::count(),
                'total_submissions' => Submission::count(),
                'global_pending_approvals' => SubmissionApproval::where('status', 'pending')
                    ->whereHas('submission', fn ($q) => $q->where('status', 'pending'))
                    ->count(),
            ];

            // Global Recent Activities
            $activities = ActivityLog::with('user:id,name,email')
                ->latest()
                ->take(10)
                ->get();
        } else {
            // Regular User / Archiver / Processor Stats
            $stats = [
                'pending_approvals' => SubmissionApproval::where('user_id', $user->id)
                    ->where('status', 'pending')
                    ->whereHas('submission', function ($q) {
                        $q->where('status', 'pending');
                    })
                    ->count(),

                'my_pending_submissions' => Submission::where('user_id', $user->id)
                    ->where('status', 'pending')
                    ->count(),

                'my_total_submissions' => Submission::where('user_id', $user->id)->count(),

                'my_approved_submissions' => Submission::where('user_id', $user->id)
                    ->where('status', 'approved')
                    ->count(),

                'pending_processing' => $isProcessor
                    ? Submission::where('status', 'approved')
                        ->where('processing_status', 'pending')
                        ->whereHas('form', fn ($f) => $f->where('processor_id', $user->id))
                        ->count()
                    : 0,
            ];
        }

        return Inertia::render('User/Dashboard', [
            'stats' => $stats,
            'activities' => $activities,
            'isSuperAdmin' => $isSuperAdmin,
            'isProcessor' => $isProcessor,
            'isGlobalViewer' => $isGlobalViewer,
            'storage' => Inertia::defer(fn () => $isSuperAdmin ? $googleDriveService->getQuota() : null),
            'insights' => Inertia::defer(fn () => $dashboardService->getDashboardInsights($user, $isGlobalViewer, $isProcessor)),
            'overdueApprovals' => Inertia::defer(fn () => $dashboardService->getOverdueApprovals($user, $isGlobalViewer)),
            'approverAverages' => Inertia::defer(fn () => $dashboardService->getApproverAverageTimes($isGlobalViewer ? null : $user->id)),
            'excludedApprovers' => Inertia::defer(fn () => $isSuperAdmin ? $dashboardService->getExcludedApproverUsers() : []),
        ]);
    }

    /**
     * Exclude a user from the approver response-time ranking (Superadmin only).
     */
    public function excludeApproverMetric(Request $request, User $user, DashboardService $dashboardService)
    {
        if (auth()->user()?->role?->key !== 'superadmin') {
            abort(403);
        }

        $dashboardService->excludeApproverFromMetrics($user->id);

        return back()->with('success', "{$user->name} telah dikeluarkan dari peringkat waktu respon approver.");
    }

    /**
     * Restore a previously excluded user back into the approver response-time ranking (Superadmin only).
     */
    public function restoreApproverMetric(Request $request, User $user, DashboardService $dashboardService)
    {
        if (auth()->user()?->role?->key !== 'superadmin') {
            abort(403);
        }

        $dashboardService->restoreApproverToMetrics($user->id);

        return back()->with('success', "{$user->name} telah dikembalikan ke peringkat waktu respon approver.");
    }
}

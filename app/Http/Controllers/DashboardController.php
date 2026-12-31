<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Models\User; // Import User
use App\Services\DashboardService;
use App\Services\GoogleDriveService;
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
            // Regular User / Archiver Stats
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
            ];
        }

        return Inertia::render('User/Dashboard', [
            'stats' => $stats,
            'activities' => $activities,
            'isSuperAdmin' => $isSuperAdmin,
            'isGlobalViewer' => $isGlobalViewer,
            'storage' => Inertia::defer(fn () => $isSuperAdmin ? $googleDriveService->getQuota() : null),
            'overdueApprovals' => Inertia::defer(fn () => $dashboardService->getOverdueApprovals($user, $isGlobalViewer)),
            'approverAverages' => Inertia::defer(fn () => $dashboardService->getApproverAverageTimes($isGlobalViewer ? null : $user->id)),
        ]);
    }
}

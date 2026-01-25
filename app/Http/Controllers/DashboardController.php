<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Form;
use App\Models\Submission;
use App\Models\SubmissionApproval;
use App\Models\User; // Import User
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    /**
     * Display the user dashboard with stats and shortcuts.
     */
    public function index(\App\Services\GoogleDriveService $googleDriveService)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        $user->load('role');

        $isSuperAdmin = $user->role && $user->role->key === 'superadmin';

        $stats = [];
        $activities = [];
        $storage = null;

        if ($isSuperAdmin) {
            // Super Admin Stats
            $stats = [
                'total_users' => User::count(),
                'total_forms' => Form::count(),
                'total_submissions' => Submission::count(),
                'global_pending_approvals' => SubmissionApproval::where('status', 'pending')->count(),
            ];

            // Global Recent Activities
            $activities = ActivityLog::with('user:id,name,email')
                ->latest()
                ->take(10)
                ->get();

            // Storage Quota
            $storage = $googleDriveService->getQuota();
        } else {
            // Regular User Stats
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
            'storage' => fn() => $isSuperAdmin ? $googleDriveService->getQuota() : null,
        ]);
    }
}

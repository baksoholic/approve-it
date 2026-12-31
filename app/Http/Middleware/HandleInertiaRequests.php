<?php

namespace App\Http\Middleware;

use App\Models\Submission;
use App\Models\SubmissionApproval;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? $request->user()->load(['role']) : null,
                'notifications' => fn () => $this->getNotifications($request),
                'badges' => fn () => $this->getNavBadges($request),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->query('error_code') === 'upload_limit_exceeded'
                    ? 'File yang Anda upload terlalu besar. Maksimal '.(config('filesystems.max_upload_size', 10240) / 1024).'MB.'
                    : $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
            ],
            'config' => [
                'max_upload_size' => config('filesystems.max_upload_size', 10240),
            ],
        ];
    }

    /**
     * Get cached notifications for the current user.
     * Cache for 30 seconds to reduce database queries.
     */
    protected function getNotifications(Request $request): array
    {
        if (! $request->user()) {
            return [];
        }

        $userId = $request->user()->id;
        $cacheKey = "user.{$userId}.notifications";

        return Cache::remember($cacheKey, 30, function () use ($request) {
            return $request->user()
                ->notifications()
                ->latest()
                ->take(5)
                ->get()
                ->toArray();
        });
    }

    /**
     * Clear notification cache for a user.
     * Call this when notifications are updated.
     */
    public static function clearNotificationCache(int $userId): void
    {
        Cache::forget("user.{$userId}.notifications");
    }

    /**
     * Get live counter badges for sidebar navigation items.
     *
     * @return array{pending_approvals: int, pending_processing: int}
     */
    protected function getNavBadges(Request $request): array
    {
        $user = $request->user();
        if (! $user) {
            return [
                'pending_approvals' => 0,
                'pending_processing' => 0,
            ];
        }

        $pendingApprovals = SubmissionApproval::where('user_id', $user->id)
            ->where('status', 'pending')
            ->whereHas('submission', function ($q) {
                $q->where('status', 'pending')
                    ->where(function ($q2) {
                        $q2->where(function ($q3) {
                            $q3->whereHas('form', fn ($f) => $f->where('approval_type', 'sequential'))
                                ->whereColumn('current_step', 'submission_approvals.order');
                        })
                            ->orWhereHas('form', fn ($f) => $f->where('approval_type', 'parallel'));
                    });
            })
            ->count();

        $roleKey = $user->role?->key;
        $pendingProcessing = 0;

        if ($roleKey === 'superadmin') {
            $pendingProcessing = Submission::where('status', 'approved')
                ->where('processing_status', 'pending')
                ->count();
        } elseif ($roleKey === 'processor') {
            $pendingProcessing = Submission::where('status', 'approved')
                ->where('processing_status', 'pending')
                ->whereHas('form', fn ($f) => $f->where('processor_id', $user->id))
                ->count();
        }

        return [
            'pending_approvals' => $pendingApprovals,
            'pending_processing' => $pendingProcessing,
        ];
    }
}

<?php

namespace App\Http\Controllers;

use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Http\Request;
use Inertia\Inertia;

class NotificationController extends Controller
{
    /**
     * Get notifications for polling.
     */
    public function poll(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->latest()
            ->take(20)
            ->get();

        return response()->json($notifications);
    }

    /**
     * Mark all unread notifications as read.
     */
    public function markAllAsRead(Request $request)
    {
        $request->user()->unreadNotifications->markAsRead();

        // Clear cache so next request gets fresh data
        HandleInertiaRequests::clearNotificationCache($request->user()->id);

        return back();
    }

    /**
     * Mark a specific notification as read and redirect to the target URL.
     */
    public function readAndRedirect(Request $request, $id)
    {
        $notification = $request->user()->notifications()->findOrFail($id);

        if (! $notification->read_at) {
            $notification->markAsRead();
            // Clear cache so user sees updated status on next load
            HandleInertiaRequests::clearNotificationCache($request->user()->id);
        }

        $targetUrl = $notification->data['action_url'] ?? route('dashboard');

        if (! $this->isSafeRedirectUrl((string) $targetUrl)) {
            $targetUrl = route('dashboard');
        }

        // Use standard redirect, Inertia handles the rest
        return redirect($targetUrl);
    }

    /**
     * Ensure redirect targets remain within this application.
     */
    private function isSafeRedirectUrl(string $url): bool
    {
        if (str_starts_with($url, '/') && ! str_starts_with($url, '//')) {
            return true;
        }

        $targetHost = parse_url($url, PHP_URL_HOST);
        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);

        return is_string($targetHost) && is_string($appHost) && strcasecmp($targetHost, $appHost) === 0;
    }

    /**
     * Delete a specific notification.
     */
    public function clear(Request $request, $id)
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->delete();

        // Clear cache so next request gets fresh data
        HandleInertiaRequests::clearNotificationCache($request->user()->id);

        return back();
    }

    /**
     * Delete all notifications.
     */
    public function clearAll(Request $request)
    {
        $request->user()->notifications()->delete();

        // Clear cache so next request gets fresh data
        HandleInertiaRequests::clearNotificationCache($request->user()->id);

        return back();
    }
}

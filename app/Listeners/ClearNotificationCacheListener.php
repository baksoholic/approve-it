<?php

namespace App\Listeners;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;
use Illuminate\Notifications\Events\NotificationSent;

class ClearNotificationCacheListener
{
    /**
     * Handle the event.
     *
     * This listener is triggered AFTER a notification is sent to the database.
     * It clears the notification cache so the user sees new notifications immediately.
     */
    public function handle(NotificationSent $event): void
    {
        // Only clear cache for database channel (not broadcast)
        if ($event->channel !== 'database') {
            return;
        }

        // Get the notifiable (user who received the notification)
        $notifiable = $event->notifiable;

        if ($notifiable instanceof User) {
            HandleInertiaRequests::clearNotificationCache($notifiable->id);
        }
    }
}

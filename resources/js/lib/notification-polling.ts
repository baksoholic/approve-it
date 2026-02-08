/**
 * Notification Polling Service
 * Simple polling mechanism for real-time notifications
 */

import { router } from '@inertiajs/react';

const NOTIFICATION_INTERVAL = 30000;

export function checkForNewNotifications() {
    try {
        router.reload({
            only: ['auth.notifications'],
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

export function startNotificationPolling(onNewNotification: (data: { count: number; timestamp: string }) => void): () => void {
    let lastCount = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const poll = () => {
        try {
            const badge = document.querySelector('[aria-label="Open notifications"] span');
            const currentCount = badge?.textContent ? parseInt(badge.textContent) : 0;

            if (currentCount > lastCount && currentCount > 0) {
                onNewNotification({
                    count: currentCount,
                    timestamp: new Date().toISOString(),
                });
                lastCount = currentCount;
                console.log('New notifications:', currentCount);
            }
        } catch (error) {
            console.error('Polling error:', error);
        }
    };

    intervalId = setInterval(poll, NOTIFICATION_INTERVAL);

    return () => {
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }
    };
}

export function stopPolling(cleanup: () => void) {
    if (typeof cleanup === 'function') {
        cleanup();
        console.log('Polling stopped');
    }
}

export function refreshNotifications() {
    try {
        router.reload({
            only: ['auth.notifications'],
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

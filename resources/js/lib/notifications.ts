// Simple notification polling service
// Fallback mechanism when WebSocket fails

export async function pollNotifications() {
    try {
        const response = await fetch(route('notifications.poll'), {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        return {
            success: true,
            data: data.notifications || [],
            timestamp: new Date().toISOString(),
        };
    } catch (error) {
        console.error('Polling error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
            success: false,
            error: errorMessage,
            timestamp: new Date().toISOString(),
        };
    }
}

// Check every 30 seconds
setInterval(() => {
    pollNotifications();
}, 30000);

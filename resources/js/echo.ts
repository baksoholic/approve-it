import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

// Reverb uses Pusher protocol, so we need to make Pusher available globally
window.Pusher = Pusher;

const pageProps = (window as any).pageProps || {};
const auth = pageProps.auth || {};
const user = auth.user;

const options: any = {
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY || 'local-key',
    wsHost: import.meta.env.VITE_REVERB_HOST || 'localhost',
    wsPort: import.meta.env.VITE_REVERB_PORT || 8080,
    wssPort: import.meta.env.VITE_REVERB_PORT || 8080,
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'https') === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: (import.meta.env.VITE_APP_URL || '') + '/broadcasting/auth',
    disableStats: true,
};

const laravelEcho = new Echo(options);

export default laravelEcho;

export const currentUserId: any = user?.id || null;

export function listenPrivate(channelName: any, eventName: any, callback: any): any {
    return laravelEcho.private(channelName).listen(eventName, callback);
}

export function leavePrivate(channelName: any): any {
    return laravelEcho.leave(channelName);
}

export function listenNewNotifications(userId: any, callback: any): any {
    if (userId) {
        // Listen to Laravel's default notification channel
        const channel = laravelEcho.private(`App.Models.User.${userId}`);
        return channel.notification(callback);
    }
}

export function listenNotificationRead(userId: any, callback: any): any {
    if (userId) {
        const channel = laravelEcho.private(`users.${userId}`);
        return channel.listen('.NotificationRead', callback);
    }
}

export function isConnected(): boolean {
    try {
        const socketId = laravelEcho.socketId();
        return socketId !== undefined && socketId !== null;
    } catch {
        return false;
    }
}

export function getConnectionState(): string {
    try {
        const socketId = laravelEcho.socketId();
        return socketId ? 'connected' : 'disconnected';
    } catch {
        return 'disconnected';
    }
}

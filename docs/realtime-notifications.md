# 🚀 Real-time Notifications Implementation Guide

## Overview

Real-time notification system using **Laravel Reverb** - Official WebSocket server from Laravel.

---

## ✅ What's Been Implemented

### 1. Backend (Laravel) ✅

**Dependencies:**
- ✅ Laravel Reverb (v1.7.1)
- ✅ Redis for broadcasting (already configured)
- ✅ Broadcasting configuration

**Events:**
- ✅ `NewNotificationEvent` - Broadcast new notifications
- ✅ `NotificationReadEvent` - Broadcast when notifications are read

**Notifications Updated:**
- ✅ `NewSubmissionCreated` - Now broadcasts real-time
- ✅ `SubmissionStatusUpdated` - Now broadcasts real-time

**Configuration Files:**
- ✅ `config/reverb.php` - Reverb server configuration
- ✅ `.env` - Updated with Reverb settings
- ✅ `app/Events/NewNotificationEvent.php`
- ✅ `app/Events/NotificationReadEvent.php`
- ✅ `app/Notifications/NewSubmissionCreated.php` - Updated to broadcast
- ✅ `app/Notifications/SubmissionStatusUpdated.php` - Updated to broadcast

### 2. Frontend (React/TypeScript) ✅

**Dependencies:**
- ✅ Laravel Echo (v2.3.0)
- ✅ Pusher JS (v8.4.0)
- ✅ Echo configuration

**Components:**
- ✅ `resources/js/echo.ts` - Echo configuration
- ✅ `resources/js/bootstrap.ts` - Echo initialization
- ✅ `resources/js/Components/Sidebar03/nav-notifications.tsx` - Real-time notifications

**Features:**
- ✅ Real-time notification reception
- ✅ Local state management for notifications
- ✅ WebSocket connection via Echo
- ✅ Time formatting helper

---

## 🔧 Configuration

### Backend (`.env`)

```env
# Broadcasting
BROADCAST_CONNECTION=reverb

# Reverb (WebSocket Server)
REVERB_SERVER=reverb
REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080
REVERB_HOST=localhost
REVERB_PORT=443
REVERB_SCHEME=http
REVERB_APP_ID=local
REVERB_APP_KEY=local-key
REVERB_APP_SECRET=local-secret

# Queue
QUEUE_CONNECTION=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_CLIENT=predis
```

### Frontend (`vite.config.ts` - VITE Variables)

```typescript
export default defineConfig({
  plugins: [laravel()],
  resolve: {
    alias: {
      '@': '/resources/js',
    },
  },
  server: {
    hmr: {
      host: 'localhost',
    },
  },
});
```

---

## 📊 How It Works

### Notification Flow

```
User A submits form
    ↓
1. Queue worker processes notification job
    ↓
2. Notification saved to database
    ↓
3. NewNotificationEvent broadcasted via Reverb
    ↓
4. Echo receives WebSocket event
    ↓
5. Frontend updates UI instantly
    ↓
6. User B sees notification badge
```

### Architecture

```
┌─────────────────────────────────────────────────┐
│                                           │
│  Laravel Reverb (WebSocket Server)        │
│                                           │
│  ├─ Redis (Pub/Sub)                   │
│  ├─ WebSocket Connections                 │
│  └─ Event Broadcasting                   │
│                                           │
└──────────────┬──────────────────────────────┘
               │
               ├──────────────┐
               │              │
        ┌────▼─────────┐│
        │               ││
   Laravel Echo      │ Frontend
   (Client)        │ (Browser)
        │               ││
        └───────┬───────┘│
                │              │
         WebSocket      │
         Connection    │
```

---

## 🎯 Usage Examples

### Backend: Dispatching Notifications

```php
// Notification class (automatic broadcasting)
$user->notify(new NewSubmissionCreated($submission));

// Manual event dispatch
use App\Events\NewNotificationEvent;

NewNotificationEvent::dispatch($user, $notificationData);
```

### Frontend: Listening for Notifications

```typescript
import { usePage } from '@inertiajs/react';

const { auth } = usePage().props as any;

// In component
useEffect(() => {
  if (auth?.user?.id) {
    windowEcho.private(`users.${auth.user.id}`)
      .listen('.NewNotification', (notification) => {
        console.log('New notification:', notification);
        // Update UI
        addNotification(notification);
      });
  }
}, [auth?.user?.id]);
```

---

## 🚀 Starting the System

### Development Mode

#### Option 1: Start All Services (Recommended)

```bash
# Start Laravel + Vite + Queue Worker + Reverb Server
pnpm run dev:all
```

**What happens:**
- ✅ PHP server at `http://127.0.0.1:8000`
- ✅ Vite dev server with hot reload
- ✅ Redis queue worker
- ✅ Reverb WebSocket server at `ws://localhost:8080`

#### Option 2: Start Only Queue Worker

```bash
# Start queue worker only (for debugging)
pnpm run dev:queue
```

#### Option 3: Start Reverb Server Separately

```bash
# Start Reverb WebSocket server only
php artisan reverb:start
```

---

## 🔍 Testing Real-time Notifications

### Test Scenario 1: New Submission

1. **Open two browser windows:**
   - Window A: User B (Approver) - logged in
   - Window B: User A (Super Admin) - logged in

2. **Submit new form in Window B:**
   - Go to `http://127.0.0.1:8000/forms/1`
   - Submit form

3. **Watch Window A (Approver):**
   - ✅ Notification bell badge appears instantly
   - ✅ No page refresh needed
   - ✅ Click bell icon → See new notification

4. **Check logs:**
   ```bash
   # Watch queue worker logs
   pnpm run dev:queue

   # Output:
   # [2026-02-08 10:30:15] Processing: App\Notifications\NewSubmissionCreated
   # [2026-02-08 10:30:15] Processed:  App\Notifications\NewSubmissionCreated 45ms DONE
   ```

### Test Scenario 2: Status Update

1. **Approve submission:**
   - Go to submission details
   - Click "Approve" button

2. **Watch User A (Submitter):**
   - ✅ Notification bell badge appears instantly
   - ✅ Shows "Submission #X was approved"

3. **Check real-time updates:**
   - No page refresh needed
   - Instant notification

---

## 📊 Monitoring & Debugging

### Check WebSocket Connection

```bash
# Browser Console
echo.connector.pusher.connection.connection.state
// Output: "connected", "disconnected", "connecting"

# Check Echo instance
window.echo.connector.pusher.connection
```

### Check Queue Worker

```bash
# View queue worker logs
pnpm run dev:queue

# Expected output:
# [2026-02-08 10:30:15] Processing: App\Notifications\NewSubmissionCreated
# [2026-02-08 10:30:15] Processed:  App\Notifications\NewSubmissionCreated 45ms DONE
```

### Check Redis

```bash
# Check Redis pub/sub
redis-cli MONITOR

# Expected output:
# 1654839123.123456 ["publish", "users.3:App.Events.NewNotification", "..."]
```

### Check Reverb Server

```bash
# Check Reverb server logs
php artisan reverb:start --verbose

# Expected output:
# [INFO] Reverb server started on 0.0.0.0:8080
# [INFO] New connection: user-12345
```

---

## 🐛 Troubleshooting

### Notifications Not Appearing

**Symptom:** No real-time updates, only work after page refresh

**Solutions:**

1. **Check Reverb server is running:**
   ```bash
   # Check if Reverb is running
   ps aux | grep reverb
   
   # Start if not running
   php artisan reverb:start
   ```

2. **Check WebSocket connection:**
   ```typescript
   // In browser console
   echo.connector.pusher.connection.connection.state
   // Should be: "connected"
   
   // If disconnected, check:
   console.log(echo.socketId)
   console.log(window.location.origin)
   ```

3. **Check broadcasting configuration:**
   ```bash
   # Check .env
   grep "BROADCAST_CONNECTION" .env
   grep "REVERB_HOST" .env
   ```

4. **Check Redis connection:**
   ```bash
   # Test Redis connection
   redis-cli ping
   
   # Expected: PONG
   ```

### Queue Worker Not Processing

**Symptom:** Jobs not being processed

**Solutions:**

1. **Restart queue worker:**
   ```bash
   pnpm run queue:restart
   pnpm run dev:queue
   ```

2. **Check queue connection:**
   ```bash
   # Check queue settings
   php artisan config:show queue
   
   # Expected: default: redis
   ```

3. **Check for failed jobs:**
   ```bash
   php artisan queue:failed
   php artisan queue:retry all
   ```

### WebSocket Connection Issues

**Symptom:** WebSocket connection errors

**Solutions:**

1. **Check CORS:**
   ```bash
   # Check config/cors.php
   cat config/cors.php
   ```

2. **Check Reverb server:**
   ```bash
   # Check if Reverb is accessible
   curl http://localhost:8080
   ```

3. **Check firewall:**
   ```bash
   # Allow WebSocket port
   sudo firewall-cmd --add-port=8080/tcp --permanent
   sudo firewall-cmd --reload
   ```

---

## 📝 Best Practices

### Backend

1. **Always use `ShouldQueue`:**
   ```php
   class MyNotification extends Notification implements ShouldQueue
   {
       // Notifications are processed asynchronously
   }
   ```

2. **Keep notification data minimal:**
   ```php
   public function toDatabase(object $notifiable): array
   {
       return [
           'id' => $this->notification->id,
           'type' => get_class($this),
           'data' => $this->notification->data,
           // Don't include full models to reduce size
       ];
   }
   ```

3. **Use private channels for user-specific data:**
   ```php
   public function broadcastOn(): array
   {
       return [
           new PrivateChannel("users.{$this->user->id}"),
       ];
   }
   ```

### Frontend

1. **Handle connection state:**
   ```typescript
   const [isConnected, setIsConnected] = useState(false);

   echo.connector.pusher.connection.bind('connected', () => {
       setIsConnected(true);
   });

   echo.connector.pusher.connection.bind('disconnected', () => {
       setIsConnected(false);
   });
   ```

2. **Clean up listeners:**
   ```typescript
   useEffect(() => {
       const channel = echo.private(`users.${userId}`);
       
       channel.listen('.NewNotification', handleNotification);

       return () => {
           channel.stopListening('.NewNotification');
       };
   }, [userId]);
   ```

3. **Show connection status in UI:**
   ```typescript
   return (
       <div>
           <div className={cn(
               "w-2 h-2 rounded-full",
               isConnected ? "bg-green-500" : "bg-red-500"
           )} />
           <span className="text-xs">
               {isConnected ? 'Connected' : 'Disconnected'}
           </span>
       </div>
   );
   ```

---

## 🚀 Production Deployment

### Reverb Configuration

For production, update `.env`:

```env
BROADCAST_CONNECTION=reverb

REVERB_SERVER=reverb
REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080

# Production server details
REVERB_HOST=your-production-server.com
REVERB_PORT=443
REVERB_SCHEME=https
REVERB_APP_ID=production
REVERB_APP_KEY=your-production-key
REVERB_APP_SECRET=your-production-secret
```

### Supervisor Configuration (Recommended)

```ini
[program:laravel-reverb]
command=php /path/to/project/artisan reverb:start
directory=/path/to/project
autostart=true
autorestart=true
user=www-data
redirect_stderr=true
stdout_logfile=/var/log/reverb.log
stderr_logfile=/var/log/reverb-error.log
```

### Nginx Configuration (Optional)

```nginx
# WebSocket proxy for Reverb
location /ws {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}
```

---

## 📚 Additional Resources

### Official Documentation

- [Laravel Reverb Documentation](https://laravel.com/docs/reverb)
- [Laravel Broadcasting Documentation](https://laravel.com/docs/broadcasting)
- [Laravel Notifications Documentation](https://laravel.com/docs/notifications)

### Package Documentation

- [Laravel Echo Documentation](https://laravel.com/docs/echo)
- [Pusher JS Documentation](https://pusher.com/docs/channels/library_api_reference/javascript)

---

## ✅ Verification Checklist

### Backend:
- [ ] Reverb package installed
- [ ] Configuration published
- [ ] Events created
- [ ] Notifications updated to broadcast
- [ ] `.env` updated with Reverb settings
- [ ] Queue worker using Redis
- [ ] Redis connection working

### Frontend:
- [ ] Laravel Echo installed
- [ ] Pusher JS installed
- [ ] Echo configuration created
- [ ] Echo initialized in bootstrap.ts
- [ ] Notification component updated
- [ ] Real-time listeners implemented
- [ ] Type safety maintained

### Testing:
- [ ] Reverb server starts successfully
- [ ] WebSocket connection established
- [ ] Notifications broadcast correctly
- [ ] Notifications received in real-time
- [ ] UI updates without page refresh
- [ ] Multiple users can receive notifications independently

---

## 🎯 Summary

**Status:** ✅ Real-time notifications implemented!

**Key Components:**
- ✅ Laravel Reverb (WebSocket server)
- ✅ Redis (Pub/Sub)
- ✅ Laravel Echo (WebSocket client)
- ✅ Broadcasting events
- ✅ Real-time UI updates

**Next Steps:**
1. Start all services: `pnpm run dev:all`
2. Test with multiple users in different browsers
3. Verify real-time updates work
4. Monitor logs and connections
5. Deploy to production with Supervisor

---

**Ready to go!** 🚀

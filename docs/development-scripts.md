# 🚀 Development Scripts Guide

## Overview

This project includes custom npm scripts for development with Redis queue support.

---

## 📋 Available Scripts

| Script | Description | Use Case |
|--------|-------------|-----------|
| `pnpm run build` | Build for production | Production deployment |
| `pnpm run dev` | Vite dev server only | Frontend development |
| `pnpm run dev:all` | Laravel + Vite + Redis Queue | Full stack development |
| `pnpm run dev:queue` | Redis queue worker only | Queue debugging |
| `pnpm run queue:listen` | Queue listener (debug mode) | Queue monitoring |
| `pnpm run queue:retry` | Retry all failed jobs | Job recovery |
| `pnpm run queue:flush` | Flush all failed jobs | Queue cleanup |
| `pnpm run queue:restart` | Restart queue workers | Queue refresh |

---

## 🔥 Main Scripts

### 1. `pnpm run dev:all` (Recommended)

**Runs 3 services simultaneously:**

```bash
pnpm run dev:all
```

**Services:**
- 🟦 **LARAVEL**: PHP server at `http://127.0.0.1:8000`
- 🟪 **VITE**: Vite dev server with hot reload
- 🟨 **QUEUE**: Redis queue worker

**Queue Worker Config:**
- Connection: `redis`
- Verbose output: Yes
- Max tries: 3
- Timeout: 90 seconds

**Output:**
```
[LARAVEL] PHP 8.4.17 Development Server (http://127.0.0.1:8000)
[VITE]  ➜  Local:   http://localhost:5173/
[QUEUE] Processing: App\Notifications\NewSubmissionCreated
[QUEUE] Processed: App\Notifications\NewSubmissionCreated 45.23ms DONE
```

---

### 2. `pnpm run dev:queue`

**Run only Redis queue worker:**

```bash
pnpm run dev:queue
```

**Use Cases:**
- Debug queue issues
- Test notification dispatch
- Monitor job processing

**Output:**
```
2026-02-08 02:30:15 App\Notifications\NewSubmissionCreated xxxxx redis default RUNNING
2026-02-08 02:30:15 App\Notifications\NewSubmissionCreated xxxxx redis default 43.15ms DONE
```

---

### 3. `pnpm run queue:listen`

**Queue listener (alternative to `work`):**

```bash
pnpm run queue:listen
```

**Differences from `work`:**
- `work`: Runs jobs sequentially, more efficient
- `listen`: Runs jobs in loop, better for debugging

**Use Cases:**
- Debugging job execution
- Testing job dispatch
- Development environment

---

## 🛠️ Queue Management Scripts

### 4. `pnpm run queue:retry`

**Retry all failed jobs:**

```bash
pnpm run queue:retry
```

**Use Cases:**
- Recover from transient failures
- Fix temporary issues
- Re-process failed jobs

**Output:**
```
Retrying [id]
Retrying [id]
All failed jobs retried!
```

---

### 5. `pnpm run queue:flush`

**Flush all failed jobs:**

```bash
pnpm run queue:flush
```

**Use Cases:**
- Clear stuck jobs
- Start fresh
- Queue cleanup

**Warning:** This will delete all failed jobs permanently!

**Output:**
```
All failed jobs deleted!
```

---

### 6. `pnpm run queue:restart`

**Restart queue workers:**

```bash
pnpm run queue:restart
```

**Use Cases:**
- Apply code changes
- Refresh worker state
- Debug queue issues

**Output:**
```
Broadcasting queue restart signal.
```

---

## 📊 Queue Worker Configuration

### Current Configuration (`.env`)

```env
QUEUE_CONNECTION=redis
REDIS_CLIENT=predis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=null
```

### Worker Flags

| Flag | Value | Description |
|------|--------|-------------|
| `redis` | Connection | Use Redis queue |
| `--verbose` | Yes | Show detailed output |
| `--tries=3` | 3 | Retry failed jobs 3 times |
| `--timeout=90` | 90s | Max job execution time |

---

## 🔍 Debugging Queue Issues

### Check Queue Status

```bash
# Check Redis queue keys
redis-cli KEYS "*queue*"

# Check queue length
redis-cli LLEN approveit_database_queues:default

# Check failed jobs
php artisan queue:failed
```

### Monitor Queue Activity

```bash
# Monitor Redis commands in real-time
redis-cli MONITOR

# Check queue worker logs
tail -f storage/logs/laravel.log
```

### Restart All Services

```bash
# Stop all running processes
pkill -f "php artisan queue:work"
pkill -f "php -S 127.0.0.1"
pkill -f "vite"

# Start fresh
pnpm run dev:all
```

---

## 🎯 Common Workflows

### 1. Start Full Development Environment

```bash
# Start all services
pnpm run dev:all

# Access:
# - Laravel: http://127.0.0.1:8000
# - Vite: http://localhost:5173 (auto-injected)
# - Queue: Running in background
```

### 2. Debug Queue Issues

```bash
# Start only queue worker
pnpm run dev:queue

# In another terminal, dispatch job
php artisan tinker
>>> $user->notify(new \App\Notifications\NewSubmissionCreated($submission));

# Watch queue worker output for processing
```

### 3. Test Notification Flow

```bash
# 1. Start queue worker
pnpm run dev:queue

# 2. In browser, submit form
# http://127.0.0.1:8000/forms/1

# 3. Watch queue worker output:
# [2026-02-08 02:30:15] Processing: App\Notifications\NewSubmissionCreated
# [2026-02-08 02:30:15] Processed: App\Notifications\NewSubmissionCreated 43.15ms DONE

# 4. Check notifications in database:
php artisan tinker
>>> $user->notifications()->latest()->take(5)->get();
```

### 4. Recover Failed Jobs

```bash
# 1. Check failed jobs
php artisan queue:failed

# 2. View failed job details
php artisan queue:failed [id]

# 3. Fix the issue (code/database)

# 4. Retry all failed jobs
pnpm run queue:retry

# 5. Monitor retry process
tail -f storage/logs/laravel.log
```

---

## ⚙️ Concurrently Configuration

The `dev:all` script uses `concurrently` to run multiple processes:

```bash
concurrently \
  -k \                    # Kill all if one fails
  -n "LARAVEL,VITE,QUEUE" \  # Process names
  -c "bgBlue.bold,bgMagenta.bold,bgYellow.bold" \  # Colors
  "php -S 127.0.0.1:8000..." \  # LARAVEL (blue)
  "pnpm run dev" \  # VITE (magenta)
  "php artisan queue:work redis --verbose --tries=3 --timeout=90"  # QUEUE (yellow)
```

---

## 🔧 Custom Queue Flags

You can customize queue worker behavior:

### For Development (Faster Debugging)

```json
"dev:queue": "php artisan queue:work redis --verbose --tries=1 --timeout=30"
```

### For Production (Reliable)

```json
"dev:queue": "php artisan queue:work redis --daemon --tries=5 --timeout=300 --sleep=3"
```

### For Testing (Stop When Empty)

```json
"dev:queue": "php artisan queue:work redis --stop-when-empty"
```

### For Specific Queue

```json
"dev:queue": "php artisan queue:work redis --queue=notifications"
```

---

## 📝 Environment-Specific Scripts

### Development (`APP_ENV=local`)

```json
{
  "dev:queue": "php artisan queue:work redis --verbose --tries=3"
}
```

**Characteristics:**
- Verbose output
- Quick retries
- Lower timeout
- Better for debugging

### Production (`APP_ENV=production`)

```json
{
  "dev:queue": "php artisan queue:work redis --daemon --tries=5 --timeout=300 --sleep=3"
}
```

**Characteristics:**
- Daemon mode (runs continuously)
- More retries
- Higher timeout
- Sleep between jobs
- Better for reliability

---

## 🚨 Troubleshooting

### Queue Worker Not Processing

**Symptoms:**
- Jobs dispatch but never processed
- Queue length keeps increasing

**Solutions:**

```bash
# 1. Check queue worker is running
ps aux | grep "queue:work"

# 2. Restart queue worker
pnpm run queue:restart

# 3. Start fresh
pnpm run dev:queue
```

---

### Jobs Keep Failing

**Symptoms:**
- Jobs fail repeatedly
- High failed job count

**Solutions:**

```bash
# 1. Check failed jobs
php artisan queue:failed

# 2. View failed job details
php artisan queue:failed [id]

# 3. Check error logs
tail -f storage/logs/laravel.log

# 4. Fix the issue (code/database)

# 5. Retry jobs
pnpm run queue:retry
```

---

### Redis Connection Refused

**Symptoms:**
- Error connecting to Redis
- Queue worker crashes

**Solutions:**

```bash
# 1. Check Redis status
sudo systemctl status valkey

# 2. Start Redis if stopped
sudo systemctl start valkey

# 3. Test connection
redis-cli ping

# 4. Check .env configuration
grep "REDIS_" .env
```

---

### Too Many Processes Running

**Symptoms:**
- Multiple queue workers
- Conflicts
- Performance issues

**Solutions:**

```bash
# 1. Stop all queue workers
pkill -f "queue:work"

# 2. Start fresh
pnpm run dev:queue

# 3. Verify single process
ps aux | grep "queue:work"
```

---

## 📚 Additional Resources

### Laravel Queue Documentation
https://laravel.com/docs/queues

### Redis Documentation
https://redis.io/documentation

### Concurrently Documentation
https://github.com/open-cli-tools/concurrently

---

## ✅ Best Practices

1. **Always use `dev:all` for development**
   - Starts all required services
   - Synchronized workflow
   - Easier debugging

2. **Monitor queue worker output**
   - Watch for errors
   - Track job processing time
   - Identify bottlenecks

3. **Handle failed jobs properly**
   - Review failed jobs regularly
   - Fix underlying issues
   - Retry jobs after fixes

4. **Use appropriate timeout values**
   - Development: Lower timeout (30-60s)
   - Production: Higher timeout (180-300s)
   - Adjust based on job complexity

5. **Keep queue worker running**
   - Development: Use `dev:all`
   - Production: Use Supervisor/Systemd
   - Monitor for crashes

---

**Status**: ✅ All scripts configured and ready to use!

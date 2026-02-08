# Queue Configuration Guide

## Overview

This application uses Laravel Queues for processing background tasks, including:
- **Notifications**: Sending notifications (NewSubmissionCreated, SubmissionStatusUpdated)
- **File Uploads**: Uploading files to Google Drive
- **Email Processing**: Sending emails via Resend

## Queue Configuration

### Current Setup

The application is configured to use **database** queue driver by default:

```env
QUEUE_CONNECTION=database
```

### Queue Configuration Options

In `.env`, you can configure the following:

```env
# Queue driver: sync, database, redis, sqs, null
QUEUE_CONNECTION=database

# Number of times a job can be attempted before failing
QUEUE_MAX_TRIES=3

# Number of seconds to wait before retrying failed job
QUEUE_RETRY_AFTER=90
```

#### Queue Drivers:

1. **sync** (Development)
   - Jobs are executed immediately (synchronous)
   - No queue worker needed
   - Slower response times for users
   - Good for local development

2. **database** (Production - Recommended for small apps)
   - Jobs are stored in the database
   - Requires queue worker to process
   - Good for production with moderate load
   - Requires running: `php artisan queue:work`

3. **redis** (Production - Recommended for high traffic)
   - Jobs are stored in Redis
   - Fastest performance
   - Requires Redis server
   - Requires running: `php artisan queue:work --queue=default,high,low`

4. **null** (Testing)
   - No queue processing
   - Jobs are discarded

## Running Queue Workers

### Development

For development, you can run the queue worker in the foreground:

```bash
php artisan queue:work
```

To see verbose output:

```bash
php artisan queue:work --verbose
```

### Production

For production, you should run the queue worker as a daemon process.

#### Option 1: Using Supervisor (Recommended)

Install Supervisor:

```bash
# Ubuntu/Debian
sudo apt-get install supervisor

# CentOS/RHEL
sudo yum install supervisor
```

Create a Supervisor configuration file:

```ini
# /etc/supervisor/conf.d/queue-worker.conf
[program:laravel-queue-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /path/to/your/project/artisan queue:work --sleep=3 --tries=3
autostart=true
autorestart=true
user=your-user
numprocs=2
redirect_stderr=true
stdout_logfile=/path/to/your/project/storage/logs/queue-worker.log
```

Update Supervisor and start the worker:

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start laravel-queue-worker:*
```

#### Option 2: Using Docker Compose

If you're using Docker, add a queue worker service to `docker-compose.yml`:

```yaml
services:
  queue-worker:
    build: .
    command: php artisan queue:work --sleep=3 --tries=3 --timeout=90
    volumes:
      - .:/var/www/html
    depends_on:
      - app
      - db
    restart: unless-stopped
```

#### Option 3: Using Systemd

Create a systemd service file:

```ini
# /etc/systemd/system/laravel-queue-worker.service
[Unit]
Description=Laravel Queue Worker
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/path/to/your/project
ExecStart=/usr/bin/php /path/to/your/project/artisan queue:work --sleep=3 --tries=3
Restart=always

[Install]
WantedBy=multi-user.target
```

Start and enable the service:

```bash
sudo systemctl enable laravel-queue-worker
sudo systemctl start laravel-queue-worker
```

## Monitoring Queues

### Check Queue Status

```bash
# Show queue information
php artisan queue:monitor

# Check failed jobs
php artisan queue:failed

# Show failed job details
php artisan queue:failed [id]
```

### Retry Failed Jobs

```bash
# Retry all failed jobs
php artisan queue:retry all

# Retry specific failed job
php artisan queue:retry [id]

# Flush all failed jobs
php artisan queue:flush
```

### Queue Commands Reference

```bash
# Start queue worker
php artisan queue:work

# Start queue worker in daemon mode (production)
php artisan queue:work --daemon

# Process only specific queue
php artisan queue:work --queue=default,emails

# Set maximum tries
php artisan queue:work --tries=3

# Set timeout (seconds)
php artisan queue:work --timeout=90

# Set sleep time between jobs (seconds)
php artisan queue:work --sleep=3

# Stop queue worker gracefully
php artisan queue:restart
```

## Queue Configuration in Code

### Notification Classes

All notification classes already implement `ShouldQueue`:

```php
class NewSubmissionCreated extends Notification implements ShouldQueue
{
    use Queueable;

    // ... notification logic
}
```

### Job Dispatching

Jobs are automatically queued when using `notify()`:

```php
$user->notify(new NewSubmissionCreated($submission));
```

### Custom Queue Names

You can specify which queue a notification/job should go to:

```php
class NewSubmissionCreated extends Notification implements ShouldQueue
{
    public $queue = 'notifications';  // Custom queue name

    // ...
}
```

Then process that queue specifically:

```bash
php artisan queue:work --queue=notifications
```

## Troubleshooting

### Jobs Not Processing

1. **Check if queue worker is running**
   ```bash
   ps aux | grep "queue:work"
   ```

2. **Check queue driver configuration**
   ```bash
   php artisan tinker
   >>> config('queue.default')
   ```

3. **Check for failed jobs**
   ```bash
   php artisan queue:failed
   ```

### Jobs Keep Failing

1. **Check logs**
   ```bash
   tail -f storage/logs/laravel.log
   ```

2. **Increase max tries**
   ```bash
   php artisan queue:work --tries=5
   ```

3. **Review failed job details**
   ```bash
   php artisan queue:failed
   ```

### Queue Workers Using Too Much Memory

1. **Restart workers periodically**
   ```bash
   php artisan queue:work --stop-when-empty
   ```

2. **Set memory limit**
   ```bash
   php -d memory_limit=256M artisan queue:work
   ```

3. **Use Supervisor to auto-restart**
   ```ini
   autorestart=true
   ```

## Best Practices

1. **Always use queues for notifications** - Don't block user requests
2. **Monitor queue health** - Set up monitoring/alerts for failed jobs
3. **Use Supervisor** - Ensures queue workers restart if they crash
4. **Multiple workers** - Run 2-4 workers for better throughput
5. **Queue priorities** - Use separate queues for high/low priority jobs
6. **Time limits** - Set appropriate timeout values
7. **Retry logic** - Handle transient failures gracefully

## Testing Queue Configuration

To test if your queue is working correctly:

1. **Create a test notification**
   ```bash
   php artisan tinker
   >>> $user = App\Models\User::first();
   >>> $user->notify(new \App\Notifications\NewSubmissionCreated(\App\Models\Submission::first()));
   ```

2. **Check the jobs table**
   ```bash
   php artisan tinker
   >>> DB::table('jobs')->count();
   ```

3. **Process the job**
   - If using sync: Job should execute immediately
   - If using database: Run `php artisan queue:work` to process

4. **Check for notifications**
   ```bash
   php artisan tinker
   >>> $user->notifications()->count();
   ```

## Additional Resources

- [Laravel Queues Documentation](https://laravel.com/docs/queues)
- [Laravel Notifications Documentation](https://laravel.com/docs/notifications)
- [Supervisor Documentation](http://supervisord.org/)

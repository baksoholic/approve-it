# Production Deployment Guide

This document outlines the necessary steps to deploy the application to a production environment.

## 1. Environment Configuration

Ensure your `.env` file is configured correctly for production:

```ini
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.com

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=your_db_name
DB_USERNAME=your_db_user
DB_PASSWORD=your_db_password

# Drivers
QUEUE_CONNECTION=database # or redis if available
SESSION_DRIVER=file # or redis
CACHE_STORE=file # or redis
```

## 2. Server Requirements

Ensure your server meets the following requirements:
- PHP >= 8.2
- Composer
- Node.js & NPM/PNPM
- MySQL / MariaDB
- Nginx / Apache

## 3. Installation Steps

### Backend (Laravel)
```bash
# Install PHP dependencies
composer install --optimize-autoloader --no-dev

# Generate app key (if first time)
php artisan key:generate

# Run database migrations
php artisan migrate --force

# Create storage symlink
php artisan storage:link

# Cache configuration and routes for speed
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### Frontend (React/Inertia)
```bash
# Install JS dependencies
pnpm install

# Build assets for production
pnpm run build
```

## 4. Scheduler (Auto-Delete Trash) & Queues

### Task Scheduler (CRITICAL)
For features like **Auto-Delete Trash (30 Days)** to work, you must add a single Cron entry to your server. This runs the Laravel scheduler every minute.

Edit crontab:
```bash
crontab -e
```

Add this line:
```cron
* * * * * cd /path-to-your-project && php artisan schedule:run >> /dev/null 2>&1
```
*Replace `/path-to-your-project` with the absolute path to your application root.*

### Queue Worker
If the application uses queued jobs (e.g., sending emails), you need to run a queue worker. Use Supervisor (Process Monitor) to keep it running.

Example Supervisor Config (`/etc/supervisor/conf.d/laravel-worker.conf`):
```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /path-to-your-project/artisan queue:work --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=1
redirect_stderr=true
stdout_logfile=/path-to-your-project/storage/logs/worker.log
stopwaitsecs=3600
```

## 5. Web Server Configuration (Nginx)

Ensure your Nginx config points to the `public` directory.

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path-to-your-project/public;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    index index.php;

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

#!/bin/sh
set -e

# Sync public assets to shared volume if it exists
if [ -d /var/www/public-shared ]; then
    echo "Syncing assets to shared volume..."
    cp -R /var/www/public/* /var/www/public-shared/
fi

# Run migrations (only if we typically want to auto-migrate, valid for single instance)
# Using `force` for production
if [ "$1" = "php-fpm" ]; then
    echo "Running migrations..."
    php artisan migrate --force
fi

exec "$@"

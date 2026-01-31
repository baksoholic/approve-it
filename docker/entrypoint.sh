#!/bin/sh
set -e

# Sync public assets to shared volume if it exists
if [ -d /var/www/public-shared ]; then
    echo "Syncing assets to shared volume..."
    cp -R /var/www/public/* /var/www/public-shared/
fi

# Run migrations (only if we typically want to auto-migrate, valid for single instance)
# Using `force` for production

echo "Waiting for database connection..."
until php -r "try { new PDO('mysql:host='.getenv('DB_HOST').';port='.(getenv('DB_PORT') ?: 3306), getenv('DB_USERNAME'), getenv('DB_PASSWORD')); } catch (PDOException \$e) { exit(1); }" > /dev/null 2>&1; do
  echo "Database is unavailable - sleeping"
  sleep 3
done

echo "Database is ready!"

if [ "$1" = "php-fpm" ]; then
    echo "Running migrations..."
    php artisan migrate --force
fi

exec "$@"

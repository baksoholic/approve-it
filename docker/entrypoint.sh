#!/bin/sh
set -e

# Create storage link first (before copying to shared volume)
if [ ! -L /var/www/public/storage ]; then
    echo "Creating storage symbolic link..."
    ln -s /var/www/storage/app/public /var/www/public/storage
fi

# Sync public assets to shared volume if it exists
if [ -d /var/www/public-shared ]; then
    echo "Syncing assets to shared volume..."
    cp -rL /var/www/public/* /var/www/public-shared/
fi

# Ensure storage directories exist (host volume might be empty)
echo "Ensuring storage directories exist..."
mkdir -p /var/www/storage/framework/cache
mkdir -p /var/www/storage/framework/sessions
mkdir -p /var/www/storage/framework/views
mkdir -p /var/www/storage/app/public
mkdir -p /var/www/storage/logs

# Fix permissions
echo "Fixing storage permissions..."
# Check if www-data user exists (alpine standard)
if id "www-data" >/dev/null 2>&1; then
    chown -R www-data:www-data /var/www/storage
    chmod -R 775 /var/www/storage
else
    chmod -R 777 /var/www/storage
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
    
    echo "Creating storage link..."
    php artisan storage:link
fi

exec "$@"

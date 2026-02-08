# 🐧 Redis Setup Guide for Fedora (Development)

## Status Check

- ✅ Redis (Valkey) sudah terinstall dan aktif
- ✅ Redis berjalan di port 6379 (confirmed: `redis-cli ping` → `PONG`)
- ✅ Laravel `.env` sudah diupdate (`QUEUE_CONNECTION=redis`)
- ❌ PHP Redis extension belum terinstall (perlu install manual)

---

## Step-by-Step Setup

### Step 1: Install PHP Redis Extension

Jalankan command ini di terminal:

```bash
# Install PHP Redis extension
sudo dnf install php-pecl-redis

# Kalau package tidak ditemukan, coba:
sudo dnf install php-redis

# Restart PHP-FPM untuk load extension
sudo systemctl restart php-fpm

# Atau restart Apache/Nginx jika perlu
sudo systemctl restart httpd
# atau
sudo systemctl restart nginx
```

**Verify installation:**

```bash
# Cek apakah extension sudah ter-load
php -m | grep redis

# Output seharusnya menampilkan: redis
```

---

### Step 2: Clear Laravel Cache

Setelah PHP Redis extension terinstall, clear cache Laravel:

```bash
cd /home/ramadhafidz/Dev/Kegabutannn/pengajuan-dokumen

# Clear config cache
php artisan config:clear

# Clear application cache
php artisan cache:clear

# Clear route cache (jika ada)
php artisan route:clear

# Clear view cache
php artisan view:clear
```

---

### Step 3: Test Redis Connection dari Laravel

Jalankan Laravel Tinker untuk test koneksi:

```bash
php artisan tinker
```

Di dalam Tinker, jalankan command ini:

```php
// Test basic connection
use Illuminate\Support\Facades\Redis;
Redis::ping();

// Output seharusnya: "pong"

// Test set dan get data
Redis::set('test-key', 'hello-redis');
$value = Redis::get('test-key');

echo $value; // Output: hello-redis

// Test delete data
Redis::del('test-key');

// Test queue connection
Queue::push(new \App\Jobs\TestJob());
// Output: Job ID

exit; // Keluar dari tinker
```

---

### Step 4: Test Queue Worker dengan Redis

Start queue worker:

```bash
# Start queue worker untuk testing
php artisan queue:work redis --verbose

# Atau untuk lebih detail:
php artisan queue:work redis --verbose --tries=3 --timeout=90
```

Buka terminal baru dan buat test job:

```bash
php artisan tinker

use Illuminate\Support\Facades\Queue;
use App\Models\User;

// Buat user pertama untuk test
$user = User::first();

// Dispatch notifikasi (ini akan masuk ke Redis queue)
$user->notify(new \App\Notifications\NewSubmissionCreated(\App\Models\Submission::first()));

// Cek queue di Redis (di terminal lain)
redis-cli LLEN laravel_database_queues:default

// Lihat semua jobs di queue
redis-cli LRANGE laravel_database_queues:default 0 -1
```

---

### Step 5: Monitor Redis

**Monitor real-time:**

```bash
# Monitor semua Redis commands
redis-cli MONITOR

# Output akan menunjukkan semua activity Laravel ke Redis
```

**Cek queue stats:**

```bash
# Masuk ke Redis CLI
redis-cli

# Cek semua keys
KEYS laravel_database_queues:*

# Cek panjang queue
LLEN laravel_database_queues:default

# Cek queue untuk notifikasi
LLEN laravel_database_queues:notifications

# Exit
exit
```

**Install Redis Insight (Optional GUI):**

Redis Insight adalah tool GUI gratis dari Redis untuk monitoring:

1. Download dari: https://redis.com/redis-enterprise/redis-insight/
2. Install dan connect ke `127.0.0.1:6379`
3. Bisa view queue, keys, memory, dll secara visual

---

## Troubleshooting

### Problem: PHP Fatal Error: Class 'Redis' not found

**Cause**: PHP Redis extension belum terinstall

**Solution**:
```bash
# Install PHP Redis extension
sudo dnf install php-pecl-redis

# Restart PHP-FPM
sudo systemctl restart php-fpm

# Verify
php -m | grep redis
```

---

### Problem: Laravel Cannot Connect to Redis

**Cause**: Redis tidak berjalan atau konfigurasi salah

**Solution**:
```bash
# Cek status Redis
sudo systemctl status valkey

# Atau:
sudo systemctl status redis

# Restart Redis
sudo systemctl restart valkey

# Test connection
redis-cli ping
# Output: PONG

# Test Laravel connection
php artisan tinker
>>> use Illuminate\Support\Facades\Redis;
>>> Redis::ping();
```

---

### Problem: Queue Worker Not Processing Jobs

**Cause**: Queue worker tidak jalan atau queue kosong

**Solution**:
```bash
# Cek apakah queue worker jalan
ps aux | grep "queue:work"

# Cek queue length
redis-cli LLEN laravel_database_queues:default

# Restart queue worker
php artisan queue:restart

# Start ulang
php artisan queue:work redis --verbose
```

---

### Problem: Jobs Keep Failing

**Cause**: Error dalam job atau timeout

**Solution**:
```bash
# Cek failed jobs
php artisan queue:failed

# Lihat failed job details
php artisan queue:failed [id]

# Retry failed job
php artisan queue:retry all

# Flush semua failed jobs
php artisan queue:flush

# Cek logs
tail -f storage/logs/laravel.log
```

---

### Problem: Valkey Service Not Found

**Cause**: Nama service di Fedora adalah `valkey`, bukan `redis`

**Solution**:
```bash
# Cek service yang ada
sudo systemctl list-units | grep -E "(redis|valkey)"

# Gunakan valkey service
sudo systemctl start valkey
sudo systemctl enable valkey

# Test connection
redis-cli ping
```

---

## Configuration Summary

### Current Redis Configuration

Di `.env`:
```env
QUEUE_CONNECTION=redis
REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=null
REDIS_DB=0
```

### Queue Worker Commands

```bash
# Start queue worker
php artisan queue:work redis

# Start dengan verbose output
php artisan queue:work redis --verbose

# Start dengan specific queue
php artisan queue:work redis --queue=default,notifications

# Start dengan retries dan timeout
php artisan queue:work redis --tries=3 --timeout=90 --sleep=3

# Start dan stop saat queue kosong
php artisan queue:work redis --stop-when-empty

# Daemon mode (background)
nohup php artisan queue:work redis > storage/logs/queue-worker.log 2>&1 &
```

---

## Verification Checklist

Setelah setup selesai, verifikasi:

- [ ] PHP Redis extension terinstall: `php -m | grep redis`
- [ ] Redis server berjalan: `redis-cli ping` → `PONG`
- [ ] Laravel bisa connect ke Redis: `Redis::ping()` di tinker
- [ ] Queue worker jalan: `php artisan queue:work redis --verbose`
- [ ] Test notifikasi berhasil diproses
- [ ] Jobs tidak masuk failed queue

---

## Next Steps

Setelah Redis berjalan dengan baik di development:

1. **Test Notifikasi dengan Redis**
   - Buat submission baru
   - Cek queue worker memproses notifikasi
   - Verifikasi notifikasi muncul di UI

2. **Monitor Performance**
   - Cek memory usage: `redis-cli INFO memory`
   - Cek queue length: `redis-cli LLEN laravel_database_queues:default`
   - Monitor logs: `tail -f storage/logs/laravel.log`

3. **Prepare Production Setup**
   - Baca `docs/queue-setup.md` untuk production
   - Setup Redis di Docker Compose untuk production

---

## Bonus: Performance Comparison

Test performance improvement dengan Redis vs Database:

```bash
# Test 1: Database queue
# Edit .env: QUEUE_CONNECTION=database
php artisan queue:work database

# Measure: Waktu memproses 100 notifikasi

# Test 2: Redis queue
# Edit .env: QUEUE_CONNECTION=redis
php artisan queue:work redis

# Measure: Waktu memproses 100 notifikasi

# Hasil biasanya: Redis 10-50x lebih cepat!
```

---

## Need Help?

Jika mengalami masalah:

1. **Cek logs**: `tail -f storage/logs/laravel.log`
2. **Debug mode**: Set `APP_DEBUG=true` di `.env`
3. **Redis status**: `sudo systemctl status valkey`
4. **Test connection**: `redis-cli ping`

---

**Status**: Siap untuk testing setelah PHP Redis extension terinstall! 🚀

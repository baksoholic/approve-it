# 🚀 Production Deployment Guide

## 📋 Overview

Dokumen ini menjelaskan cara deploy sistem notifikasi (Redis + Reverb + Laravel Queue) ke production dengan aman menggunakan Docker dan GitHub Actions.

## 🏗️ Architecture Production

```
┌─────────────────────────────────────────────────────────────┐
│                         VPS SERVER                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │   Nginx  │  │  PHP-FPM │  │  Redis   │  │  MySQL   │    │
│  │   :80    │  │  (app)   │  │  :6379   │  │  :3306   │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
│       │             │             │             │           │
│  ┌────┴─────────────┴─────────────┴─────────────┘           │
│  │               Docker Network (app-network)               │
│  └─────────────────────────────────────────────────────────┘│
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │  Queue   │  │Reverb WS │  │Scheduler │                  │
│  │  Worker  │  │  :8080   │  │ (cron)   │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Prerequisites

### 1. VPS Requirements
- **OS**: Ubuntu 22.04 LTS atau newer
- **RAM**: Minimum 2GB (4GB recommended)
- **Storage**: 20GB+ SSD
- **Docker**: Sudah terinstall
- **Docker Compose**: v2.0+

### 2. Domain & SSL
- Domain yang sudah pointing ke VPS
- SSL Certificate (gunakan Let's Encrypt)

### 3. GitHub Secrets
Tambahkan secrets berikut di GitHub Repository → Settings → Secrets and variables → Actions:

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `VPS_HOST` | IP atau domain VPS | `203.0.113.1` atau `server.yourdomain.com` |
| `VPS_USERNAME` | SSH username | `deploy` atau `ubuntu` |
| `VPS_SSH_KEY` | Private key untuk SSH | -----BEGIN OPENSSH PRIVATE KEY----- |
| `VPS_PORT` | SSH port (default 22) | `22` |
| `CR_PAT` | GitHub Container Registry token | `ghp_xxxxxxxxxxxx` |
| `APP_PORT` | Port untuk aplikasi (default 8000) | `8000` atau `80` |
| `ENV_PRODUCTION` | **Seluruh isi file .env** | Lihat bagian .env setup |

## 🔐 Environment Setup

### 1. Generate Production .env

Copy `.env.docker` ke file baru dan isi semua value:

```bash
cp .env.docker .env.production
```

**WAJIB diubah:**

```env
# Application
APP_KEY=base64:ISI_DENGAN_KEY_GENERATE  # php artisan key:generate --show
APP_URL=https://your-domain.com

# Database (Buat password yang kuat!)
DB_PASSWORD=your_very_secure_random_password_here

# Reverb (Generate random strings)
REVERB_APP_ID=approveit-prod
REVERB_APP_KEY=base64:random_key_here_min_32_chars
REVERB_APP_SECRET=your_secret_here_min_32_chars

# Mail
RESEND_API_KEY=re_your_actual_resend_key

# Google Drive (Opsional)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_encrypted_secret
GOOGLE_REFRESH_TOKEN=your_token
GOOGLE_FOLDER_ID=your_folder_id
```

### 2. Add to GitHub Secret

Copy seluruh isi `.env.production` dan paste ke GitHub Secret `ENV_PRODUCTION`:

```bash
cat .env.production | pbcopy  # Mac
# atau
cat .env.production | xclip -selection clipboard  # Linux
```

## 🚀 Deployment Steps

### First Time Setup on VPS

1. **SSH ke VPS:**
```bash
ssh user@your-vps-ip
```

2. **Create directory:**
```bash
mkdir -p ~/app/approveit
cd ~/app/approveit
```

3. **Setup SSH key** (untuk GitHub Actions):
```bash
# Add public key ke ~/.ssh/authorized_keys
```

4. **Login GitHub Container Registry secara manual pertama kali:**
```bash
docker login ghcr.io -u YOUR_GITHUB_USERNAME
# Masukkan Personal Access Token (CR_PAT)
```

### Trigger Deployment

Deployment otomatis berjalan saat push ke branch `main`:

```bash
git add .
git commit -m "Prepare for production"
git push origin main
```

Atau trigger manual di GitHub → Actions → CI/CD Deployment → Run workflow

## 🧪 Verify Deployment

### 1. Check Container Status
```bash
cd ~/app/approveit
docker compose -f docker-compose.prod.yml ps
```

Expected output:
```
NAME                STATUS          PORTS
approval-app        Up 2 minutes    9000/tcp
approval-web        Up 2 minutes    0.0.0.0:8000->80/tcp
approval-mysql      Up 2 minutes    3306/tcp
approval-redis      Up 2 minutes    6379/tcp
approval-reverb     Up 2 minutes    8080/tcp
approval-queue      Up 2 minutes
approval-scheduler  Up 2 minutes
```

### 2. Check Logs
```bash
# Semua service
docker compose -f docker-compose.prod.yml logs -f

# Spesifik service
docker compose -f docker-compose.prod.yml logs -f reverb
docker compose -f docker-compose.prod.yml logs -f queue
docker compose -f docker-compose.prod.yml logs -f app
```

### 3. Test Notification System
```bash
# Masuk ke container app
docker compose -f docker-compose.prod.yml exec app sh

# Test Redis connection
php artisan tinker --execute="dd(Redis::ping());"

# Check queue status
php artisan queue:monitor redis:default

# Test Reverb
curl http://localhost:8080
```

### 4. Browser Test
- Buka aplikasi di browser
- Buat submission baru
- Verifikasi notifikasi masuk real-time

## 🔍 Troubleshooting

### Issue: Queue tidak proses job
```bash
# Restart queue worker
docker compose -f docker-compose.prod.yml restart queue

# Check failed jobs
docker compose -f docker-compose.prod.yml exec app php artisan queue:failed
```

### Issue: WebSocket tidak connect
```bash
# Check Reverb logs
docker compose -f docker-compose.prod.yml logs reverb

# Verify Reverb port
docker compose -f docker-compose.prod.yml exec app php artisan reverb:connections
```

### Issue: Redis connection error
```bash
# Check Redis
docker compose -f docker-compose.prod.yml exec redis redis-cli ping
# Harusnya response: PONG
```

### Issue: Database migration error
```bash
# Jalankan migrasi manual
docker compose -f docker-compose.prod.yml exec app php artisan migrate --force
```

## 🔒 Security Best Practices

### 1. File Permissions
```bash
# Pastikan .env tidak readable oleh user lain
chmod 600 ~/app/approveit/.env
```

### 2. Firewall
```bash
# Allow only necessary ports
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw enable
```

### 3. SSL/TLS
Gunakan Let's Encrypt dengan Nginx:

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Generate certificate
sudo certbot --nginx -d your-domain.com
```

### 4. Regular Updates
```bash
# Update Docker images weekly
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d

# Cleanup unused images
docker system prune -af
```

## 📊 Monitoring

### Resource Usage
```bash
# Docker stats
docker stats

# Container resource usage
docker compose -f docker-compose.prod.yml top
```

### Log Aggregation (Opsional)
Setup centralized logging dengan Loki atau ELK stack untuk production yang lebih besar.

## 🔄 Rollback

Jika deployment gagal:

```bash
cd ~/app/approveit

# Rollback ke image sebelumnya
docker compose -f docker-compose.prod.yml pull ghcr.io/username/repo:previous-sha
docker compose -f docker-compose.prod.yml up -d

# Atau restart container saat ini
docker compose -f docker-compose.prod.yml restart
```

## 📝 Checklist Pre-Deploy

- [ ] `.env.production` sudah lengkap dan benar
- [ ] GitHub Secrets sudah diisi semua
- [ ] VPS sudah siap dengan Docker
- [ ] Domain sudah pointing ke VPS
- [ ] SSL certificate sudah aktif
- [ ] Database backup sudah dibuat (jika upgrade)
- [ ] Test di staging environment berhasil

## 🆘 Emergency Contacts

Jika deployment gagal dan aplikasi down:

1. **Quick Restore:**
```bash
cd ~/app/approveit
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d
```

2. **Check GitHub Actions logs** untuk error detail

3. **Manual deploy** sebagai fallback:
```bash
# Di VPS
docker pull ghcr.io/username/repo:latest
docker compose -f docker-compose.prod.yml up -d
```

---

## ✅ Post-Deploy Verification

Setelah deploy berhasil, verifikasi:

1. ✅ Website accessible via HTTPS
2. ✅ Login berfungsi
3. ✅ Submit form berfungsi
4. ✅ Notifikasi real-time berfungsi (WebSocket)
5. ✅ Queue worker memproses jobs
6. ✅ Redis caching berfungsi
7. ✅ Database migrations applied
8. ✅ Storage link berfungsi

---

**Selamat!** Sistem notifikasi Anda sudah production-ready! 🎉

# Panduan Deployment CI/CD (GitHub Actions + Docker VPS)

Dokumen ini menjelaskan cara setup dan deployment otomatis aplikasi Laravel + Inertia.js ke VPS menggunakan Docker dan GitHub Actions.

## 1. Arsitektur Deployment

- **GitHub Actions**: Melakukan build image Docker otomatis saat ada push ke branch `main`, lalu push image ke GitHub Container Registry (GHCR).
- **Docker Compose (VPS)**: Orchestrator yang berjalan di VPS untuk menjalankan aplikasi (App + Nginx).
- **SSH Command**: Workflow akan masuk ke VPS via SSH untuk melakukan `docker compose up -d` dengan image terbaru.

## 2. Persiapan VPS (OS: AlmaLinux)

Pastikan VPS Anda menggunakan AlmaLinux dan sudah terinstall Docker & Docker Compose.

### A. Install Docker

```bash
# Hapus versi lama (jika ada)
sudo dnf remove docker \
                  docker-client \
                  docker-client-latest \
                  docker-common \
                  docker-latest \
                  docker-latest-logrotate \
                  docker-logrotate \
                  docker-engine

# Install utilities
sudo dnf install -y yum-utils

# Tambahkan repository Docker
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo

# Install Docker
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Start & Enable Docker Service
sudo systemctl start docker
sudo systemctl enable docker
```

### B. Membuat User Khusus Deployment

**PENTING:** Jangan gunakan `root` untuk deployment. Kita akan membuat user `deployer`.

```bash
# 1. Buat user baru 'deployer'
sudo adduser deployer
sudo passwd deployer  # Set password yang kuat

# 2. Masukkan ke grup docker (agar bisa run command docker tanpa sudo)
sudo usermod -aG docker deployer

# 3. Siapkan folder .ssh
su - deployer
mkdir -p ~/.ssh
chmod 700 ~/.ssh
touch ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

---

## 3. Manajemen Akses SSH (Kunci Deployment)

Di tahap ini, kita akan mengatur kunci akses. Ada **Dua Pintu** yang harus kita buka di VPS.

### Kenapa perlu dua kunci berbeda?
1.  **Kunci Pribadi (PC Anda -> VPS):**
    *   **Tujuan:** Agar Anda (Developer) bisa masuk ke VPS untuk maintenance, cek log, atau fix bug manual.
    *   **Keamanan:** Kunci ini ada di laptop Anda. Hanya Anda yang pegang.
2.  **Kunci Robot (GitHub Actions -> VPS):**
    *   **Tujuan:** Agar "Robot" GitHub bisa masuk sebentar saja untuk mengupdate aplikasi saat ada kode baru.
    *   **Keamanan:** Kunci ini kita simpan di GitHub Secrets. Kita bedakan agar jika suatu saat kita ingin menyetop akses GitHub (misal ganti platform CI/CD), kita cukup hapus kunci robot tanpa kehilangan akses kita sendiri.

### Akses 1: Dari PC Anda ke VPS
*(Lakukan ini di Terminal Laptop/PC Anda)*

1.  Cek apakah Anda sudah punya key: `ls ~/.ssh/id_ed25519.pub`
2.  Jika belum ada, buat baru: `ssh-keygen -t ed25519`
3.  Lihat isinya: `cat ~/.ssh/id_ed25519.pub`
4.  Copy isi text tersebut (mulai dari `ssh-ed25519 AAAA...`).
5.  **Di VPS (user deployer):** Buka `nano ~/.ssh/authorized_keys`, lalu paste di baris paling atas.

### Akses 2: Dari GitHub Actions ke VPS (CI/CD)
*(Lakukan ini di Terminal Laptop/PC Anda untuk generate kuncinya)*

Kita butuh kunci baru khusus untuk robot ini.

1.  Buat kunci baru dengan nama beda:
    ```bash
    ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_deploy_key
    ```
    *(Kosongkan passphrase saat diminta)*

2.  Akan muncul 2 file:
    *   `github_deploy_key`: **KUNCI RAHASIA** (Pegangan Robot).
    *   `github_deploy_key.pub`: **KUNCI GEMBOK** (Disimpan di VPS).

3.  **Pasang Gembok di VPS:**
    *   Buka file `github_deploy_key.pub` di laptop: `cat ~/.ssh/github_deploy_key.pub`
    *   Copy isinya.
    *   **Di VPS (user deployer):** Buka kembali `nano ~/.ssh/authorized_keys`.
    *   Paste di baris baru (di bawah kunci pribadi Anda tadi).
    *   Simpan (`Ctrl+O`, `Enter`, `Ctrl+X`).

    *Sekarang file `authorized_keys` di VPS punya 2 baris: satu untuk Anda, satu untuk GitHub.*

4.  **Berikan Kunci Rahasia ke GitHub:**
    *   Buka file `github_deploy_key` di laptop: `cat ~/.ssh/github_deploy_key`
    *   Copy **semua teks** (termasuk `-----BEGIN...` sampai `...END-----`).
    *   Lanjut ke langkah Setup GitHub di bawah.

---

## 4. Konfigurasi GitHub Repository

Masuk ke repository GitHub -> **Settings** -> **Secrets and variables** -> **Actions**.
Tambahkan **Repository Secrets** berikut:

| Nama Secret | Deskripsi | Value |
|-------------|-----------|-------|
| `VPS_HOST` | IP Public VPS | `202.10.48.227` (Contoh) |
| `VPS_USERNAME` | User yang kita buat tadi | `deployer` |
| `VPS_PORT` | Port SSH VPS | `22` |
| `VPS_SSH_KEY` | Private Key Khusus Robot CI/CD | Isi dari file `github_deploy_key` tadi |

## 5. Persiapan Direktori Aplikasi di VPS

Login ke VPS sebagai `deployer` (sekarang Anda bisa login tanpa password karena sudah setup Akses 1).

```bash
ssh deployer@IP_VPS

# Buat folder aplikasi
mkdir -p ~/app
cd ~/app

# Buat file .env production
# Copy isi .env dari local, sesuaikan DB_PASSWORD dll
nano .env
```

## 6. Cara Penggunaan

1.  **Commit & Push**: Lakukan perubahan kode, commit, lalu push ke branch `main`.
2.  **Monitor Action**: Buka tab **Actions** di GitHub untuk melihat proses build & deploy.
3.  **Selesai**: Jika checklist hijau, aplikasi di VPS sudah terupdate otomatis.

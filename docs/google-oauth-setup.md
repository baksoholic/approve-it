# Cara Setup Google OAuth Credentials

Panduan untuk mendapatkan Google Client ID dan Client Secret.

## Langkah 1: Buka Google Cloud Console

1. Buka [Google Cloud Console](https://console.cloud.google.com)
2. Login dengan akun Google kamu

## Langkah 2: Buat Project Baru

1. Klik dropdown project di header (kiri atas)
2. Klik **"New Project"**
3. Isi nama project (contoh: `ApproveIt`)
4. Klik **"Create"**
5. Tunggu sampai project selesai dibuat, lalu pilih project tersebut

## Langkah 3: Konfigurasi OAuth Consent Screen

1. Di sidebar, pergi ke **APIs & Services** → **OAuth consent screen**
2. Pilih **External** → **Create**
3. Isi form:
   - **App name**: `ApproveIt`
   - **User support email**: Email kamu
   - **Developer contact**: Email kamu
4. Klik **Save and Continue**
5. Di halaman Scopes, klik **Save and Continue** (skip)
6. Di halaman Test users, klik **Save and Continue** (skip)
7. Review dan klik **Back to Dashboard**

## Langkah 3a: Tambahkan Test Users (PENTING!)

> **⚠️ Langkah ini WAJIB!** Tanpa menambahkan test user, kamu akan mendapat error "Access blocked: Approval belum menyelesaikan proses verifikasi Google".

1. Di halaman **OAuth consent screen**, scroll ke bawah ke bagian **Test users**
2. Klik **+ ADD USERS**
3. Masukkan **email Google** yang akan kamu gunakan untuk login (bisa email pribadi kamu)
4. Klik **Save**
5. Email tersebut sekarang bisa login ke aplikasi meskipun app masih dalam mode Testing

## Langkah 4: Buat OAuth 2.0 Credentials

1. Di sidebar, pergi ke **APIs & Services** → **Credentials**
2. Klik **+ Create Credentials** → **OAuth client ID**
3. Isi form:
   - **Application type**: `Web application`
   - **Name**: `ApproveIt Web`
   - **Authorized redirect URIs**: 
     - Development: `http://127.0.0.1:8000/auth/google/callback`
     - Production: `https://yourdomain.com/auth/google/callback`
4. Klik **Create**

## Langkah 5: Copy Credentials

Setelah dibuat, akan muncul popup dengan:
- **Client ID**: `xxxxx.apps.googleusercontent.com`
- **Client Secret**: `GOCSPX-xxxxxx`

Copy kedua nilai tersebut.

## Langkah 6: Tambahkan ke .env

Buka file `.env` dan tambahkan:

```env
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxx
GOOGLE_REDIRECT_URI=http://127.0.0.1:8000/auth/google/callback
```

## Langkah 7: Untuk Production

Jika sudah deploy ke production:

1. Kembali ke **Credentials** di Google Cloud Console
2. Edit OAuth client yang sudah dibuat
3. Tambahkan Authorized redirect URI production:
   - `https://yourdomain.com/auth/google/callback`
4. Update `GOOGLE_REDIRECT_URI` di `.env` production

## Troubleshooting

| Error | Solusi |
|-------|--------|
| `redirect_uri_mismatch` | Pastikan URI di `.env` **sama persis** dengan yang di Google Console |
| `access_denied` atau "Approval belum menyelesaikan proses verifikasi Google" | **Email belum ditambahkan sebagai Test User!** Kembali ke Langkah 3a dan tambahkan email kamu |
| `invalid_client` | Client ID atau Secret salah |

## Catatan Penting

- Untuk development, gunakan `http://127.0.0.1:8000` (bukan `localhost`)
- OAuth consent screen dalam mode "Testing" hanya bisa diakses oleh test users yang ditambahkan
- Untuk production, kamu perlu submit app untuk verification jika ingin semua user bisa akses

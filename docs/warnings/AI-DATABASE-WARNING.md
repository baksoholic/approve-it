# PERINGATAN UNTUK AI ASSISTANT

> **BACA INI SEBELUM MENGUBAH APAPUN TERKAIT DATABASE ATAU DOCKER!**

---

## JANGAN PERNAH LAKUKAN INI

### 1. Docker Commands Berbahaya

```bash
# DILARANG - Menghapus semua volumes termasuk database!
docker compose down -v

# DILARANG - Menghapus volumes yang tidak terpakai!
docker volume prune

# DILARANG - Menghapus semua data!
docker system prune -a --volumes
```

### 2. Mengubah Volume Configuration

```yaml
# DILARANG mengubah konfigurasi volume database tanpa persetujuan!
volumes:
  db_data:
    name: approveit_db_permanent
    external: true  # JANGAN UBAH INI!
```

### 3. Migrasi Destructive

```bash
# DILARANG tanpa backup!
php artisan migrate:fresh
php artisan migrate:reset
php artisan db:wipe
```

---

## YANG AMAN DILAKUKAN

```bash
# OK - Stop containers tanpa hapus volume
docker compose down

# OK - Start containers
docker compose up -d

# OK - Pull images baru
docker compose pull

# OK - Migrasi incremental
php artisan migrate

# OK - Cleanup images saja (bukan volumes)
docker system prune -f
```

---

## SEBELUM MENGUBAH docker-compose.prod.yml

1. **TANYA DULU** ke user sebelum mengubah apapun terkait:
   - Volume configuration
   - Database service
   - MySQL environment variables

2. **BACKUP DULU** jika harus mengubah:
   ```bash
   docker exec approval-mysql mysqldump -u mysqldeployer -pLaatahzan80 --no-tablespaces approveit > backup.sql
   ```

3. **TEST DI LOCAL DULU** sebelum deploy ke production

---

## KONFIGURASI DATABASE PRODUCTION

| Item | Value | JANGAN UBAH! |
|------|-------|--------------|
| Volume Name | `approveit_db_permanent` | LOCKED |
| External | `true` | LOCKED |
| Container | `approval-mysql` | LOCKED |
| Database | `approveit` | LOCKED |

---

## SEJARAH INCIDENT

### 8 Februari 2026 - Database Hilang
- **Penyebab**: Volume docker-compose berubah, Docker buat volume baru yang kosong
- **Data hilang**: 31 users, 42 submissions
- **Recovery**: Manual copy dari volume lama
- **Solusi**: Pakai `external: true` agar volume tidak pernah dibuat ulang

---

## CHECKLIST SEBELUM DEPLOY

- [ ] Tidak ada perubahan di bagian `volumes:` 
- [ ] Tidak ada perubahan di `mysql` service
- [ ] Tidak ada command `down -v` atau `volume prune`
- [ ] Sudah backup database (jika perubahan besar)

---

**INGAT: Data production TIDAK BISA dikembalikan jika sudah hilang!**

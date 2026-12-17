# Direktori Backup Database — BENTANG Lampung

Direktori ini digunakan untuk menyimpan arsip backup lokal PostgreSQL (`.dump`, `.sql`, `.sql.gz`).

> **PERINGATAN KEAMANAN**: Seluruh file backup database (termasuk `*.dump`, `*.sql`, `*.bak`) **diabaikan oleh `.gitignore`** dan **DILARANG di-commit ke Git atau dibagikan secara publik** karena memuat data akun pengguna (`system.users`), hash kredensial, audit log, dan data operasional instansi.

## Prosedur Backup (Custom Archive `-Fc`)

Gunakan `pg_dump` yang sesuai dengan versi server PostgreSQL (PostgreSQL 17.10). Jangan menuliskan password pada command line; biarkan `pg_dump` meminta password secara interaktif:

```powershell
# Backup database utama
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -Fc -h 127.0.0.1 -p 5432 -U postgres -d bentang_lampung -f "database\backups\bentang_lampung_$(Get-Date -Format 'yyyyMMdd_HHmmss').dump"

# Backup database testing (opsional)
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -Fc -h 127.0.0.1 -p 5432 -U postgres -d bentang_test -f "database\backups\bentang_test_$(Get-Date -Format 'yyyyMMdd_HHmmss').dump"
```

## Validasi Integritas Backup

```powershell
# Verifikasi checksum SHA-256
Get-FileHash -Algorithm SHA256 database\backups\<nama_file>.dump

# Verifikasi daftar objek TOC tanpa melakukan restore
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --list database\backups\<nama_file>.dump
```

## Prosedur Restore (ke Database Baru/Kosong)

```powershell
# 1. Buat database tujuan dan pasang ekstensi wajib sebagai `postgres`
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "CREATE DATABASE bentang_lampung_restore;"
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d bentang_lampung_restore -c 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; CREATE EXTENSION IF NOT EXISTS postgis;'

# 2. Restore arsip custom format (gunakan --no-owner bila memulihkan dengan role berbeda)
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h 127.0.0.1 -p 5432 -U postgres -d bentang_lampung_restore --no-owner --exit-on-error database\backups\<nama_file>.dump
```

> Setelah restore selesai pada lingkungan baru, jalankan skrip hak akses di `database/scripts/security/` agar role non-superuser (`bentang_app`, `bentang_etl`, `bentang_test_user`) memiliki izin yang sesuai.


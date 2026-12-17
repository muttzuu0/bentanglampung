# Technical Guide — Bentang Lampung

Panduan teknis terpadu untuk arsitektur sistem, referensi REST API, setup basis data PostgreSQL/PostGIS, pemisahan role *least privilege*, konfigurasi environment, pipeline data kanonik, persiapan deployment produksi, pemeliharaan, dan serah terima **Bentang Lampung** (`D:\bentanglampung`).

> **Dokumen Terkait:** [README.md](../README.md) · [TESTING_REPORT.md](TESTING_REPORT.md) · [Prosedur Backup & Restore](../database/backups/README.md)

---

## Daftar Isi

1. [Arsitektur Sistem & Alur Data Kanonik](#1-arsitektur-sistem--alur-data-kanonik)
2. [Referensi Endpoint REST API (`/api/v1`)](#2-referensi-endpoint-rest-api-apiv1)
3. [Struktur Basis Data Multi-Skema & Geospasial](#3-struktur-basis-data-multi-skema--geospasial)
4. [Setup Database & Pemisahan 4 Role PostgreSQL](#4-setup-database--pemisahan-4-role-postgresql)
5. [Konfigurasi Environment (Backend, Testing, Frontend, ETL)](#5-konfigurasi-environment-backend-testing-frontend-etl)
6. [Instalasi Mesin Baru & Pipeline Dataset](#6-instalasi-mesin-baru--pipeline-dataset)
7. [Persiapan Deployment Produksi](#7-persiapan-deployment-produksi)
8. [Troubleshooting, Pemeliharaan & Serah Terima](#8-troubleshooting-pemeliharaan--serah-terima)

---

## 1. Arsitektur Sistem & Alur Data Kanonik

```mermaid
flowchart LR
    Publik["Pengguna Publik (Browser)"] --> SPA["Frontend SPA\nReact 19 + TypeScript + Vite\nLeaflet / React-Leaflet"]
    Admin["Administrator (Browser)"] --> SPA

    SPA -->|"REST JSON + Sanctum Cookie/CSRF\n(/api/v1 & /sanctum)"| API["Backend API\nLaravel 13 + PHP 8.3+"]

    API -->|"Target Role: bentang_app"| PG[("PostgreSQL 17 + PostGIS 3.6\nDB: bentang_lampung")]
    CLI["Artisan CLI\n(data:ingest-prodeskel,\ndata:publish-canonical)"] --> PG
    ETL["Utilitas Python ETL\n(etl/scripts/*.py)"] -->|"Target Role: bentang_etl"| PG
    Raw["Dataset Mentah Prodeskel\n(PRODESKEL_RAW_PATH)"] --> CLI
```

### Pipeline Kanonik 4 Tahap

1. **Registry Definisi (`backend/config/canonical_datasets.php` → `system.dataset_registries`):** Mendefinisikan `43` dataset (`35` berstatus `ready` untuk publik, `1` referensi master `master_desa_kelurahan`, dan `7` berstatus `pending_semantics`/`not_ingested` menunggu verifikasi *codebook* semantik).
2. **Staging Ingestion (`php artisan data:ingest-prodeskel`):** Membaca berkas CSV/XLS Prodeskel, memverifikasi checksum SHA-256, merekonsiliasi kode wilayah ke `master_data.desa`, dan menyimpan baris mentah (*immutable*) serta hasil parsing 1:1 pada `staging.{ingestion_runs, ingestion_files, raw_rows, parsed_rows}` sambil mengkarantina baris bermasalah.
3. **Canonical Publication (`php artisan data:publish-canonical`):** Memublikasikan baris `PUBLISH_CANDIDATE` ke `35` tabel fakta `operasional.*` terikat pada `publication_run_id` baru, meringkas duplikat identik, memperbarui `system.canonical_publication_runs`, `canonical_publication_datasets`, `canonical_fact_index`, `canonical_fact_provenance`, lalu mengalihkan pointer tunggal `system.canonical_publication_state (id=1)` secara atomik.
4. **Penyajian & Pembaruan Terkendali:**
   - **Publik:** Dilayani oleh `CanonicalApiController` (`CanonicalQueryService`, `CanonicalWebGisService`, `CanonicalSummaryService`, `CanonicalDashboardService`) dan `GisController`.
   - **Administrator:** Pembaruan baris manual dan impor CSV/XLSX melalui `DatasetViewerController` serta `EtlController` (`CanonicalAdminImportService`), disertai pencatatan di `system.data_submissions` dan `system.audit_logs` serta pembatalan cache kanonik otomatis.

---

## 2. Referensi Endpoint REST API (`/api/v1`)

Seluruh endpoint JSON dilindungi middleware `SecurityHeaders` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

### A. Endpoint Publik (Tanpa Autentikasi)

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/up` | Health check backend Laravel |
| `GET` | `/api/v1/public/data-catalog` | Katalog dataset publik (`35` dataset aktif) |
| `GET` | `/api/v1/public/panduan-pdf` | Unduh / pratinjau (`?inline=1`) panduan publik PDF |
| `POST` | `/api/v1/public/contact` | Pengiriman pesan masyarakat (`throttle:6,1`) |
| `GET` | `/api/v1/public/gis/{provinsi,kabupaten,kecamatan,desa,search,datasets}` | Layer GeoJSON batas administrasi & pencarian wilayah |
| `GET` | `/api/v1/public/canonical/datasets` | Daftar `35` dataset kanonik aktif & kategori presentasi |
| `GET` | `/api/v1/public/canonical/availability` | Ketersediaan data per dataset untuk wilayah tertentu |
| `GET` | `/api/v1/public/canonical/data/{dataset_key}` | Query data indikator kanonik (`?level=...&kode=...`) |
| `GET` | `/api/v1/public/canonical/timeseries/{dataset_key}` | Query deret waktu indikator kanonik |
| `GET` | `/api/v1/public/canonical/wilayah/{level}/{kode}/summary` | Ringkasan metrik wilayah (`provinsi`/`kabupaten`/`kecamatan`/`desa`; kode tanpa titik, mis. `1871`) |
| `GET` | `/api/v1/public/canonical/fact/{dataset_key}/{fact_id}` | Detail fakta & lineage provenance (`fact_id` wajib UUID) |
| `GET` | `/api/v1/public/canonical/webgis/layer` | GeoJSON tematik WebGIS gabungan geometri + nilai indikator |
| `GET` | `/api/v1/public/canonical/dashboard` | Agregasi KPI dashboard publik |
| `GET` | `/api/v1/master/{provinsi,kabupaten,kecamatan,desa}` | Referensi tabel master wilayah |

### B. Autentikasi, MFA & Pengelolaan Sesi

| Method | Endpoint | Middleware | Fungsi |
|---|---|---|---|
| `GET` | `/sanctum/csrf-cookie` | `web` | Inisialisasi cookie CSRF SPA |
| `POST` | `/api/v1/auth/login` | `web`, `throttle:login` (`5/mnt`) | Login administrator (sesi penuh atau state MFA / ganti sandi wajib) |
| `POST` | `/api/v1/auth/verify-2fa` | `web`, `throttle:2fa` (`5/mnt`) | Verifikasi/aktivasi TOTP 2FA atau *recovery code* |
| `POST` | `/api/v1/auth/force-change-password` | `web`, `throttle:email-resend` | Penggantian kata sandi wajib untuk akun baru/reset |
| `POST` | `/api/v1/auth/mfa/email/{request,verify}` | `web`, `throttle` | Permintaan & verifikasi Email OTP saat login |
| `POST` | `/api/v1/auth/{forgot-password,reset-password}` | `throttle` | Lupa & reset kata sandi via surel |
| `GET/POST/PUT` | `/api/v1/auth/{me,logout,logout-other-devices,trust-device,profile,password}` | `auth:sanctum`, `absolute_timeout` | Profil aktif, logout, cabut sesi lain, perangkat tepercaya, ubah profil/sandi |
| `POST/GET/DELETE` | `/api/v1/auth/mfa/email/setup/{request,verify}` & `/api/v1/auth/mfa/trusted-devices` | `auth:sanctum`, `absolute_timeout` | Setup verifikasi surel MFA & manajemen *trusted devices* |

### C. Endpoint Administrator (`auth:sanctum`, `permission:SUPER_ADMIN`)

| Method | Endpoint (`/api/v1/admin/...`) | Fungsi |
|---|---|---|
| `GET` | `dashboard`, `dashboard/readiness`, `notifications`, `wilayah/directory`, `users/lookup` | Dashboard KPI, kesiapan dataset, notifikasi, direktori wilayah |
| `GET/POST/PUT/DELETE` | `contacts`, `contacts/mark-all-read`, `contacts/{contact}` | Manajemen & balasan pesan kontak masyarakat |
| `GET` | `data-catalog`, `produksi/overview` | Katalog dataset admin & ringkasan produksi |
| `GET/POST/PUT/DELETE` | `data-viewer/{table}`, `.../rows`, `.../rows/{rowId}`, `.../export` | CRUD baris dataset kanonik & ekspor CSV/XLSX (sanitasi *formula injection*) |
| `POST/GET` | `etl/import`, `etl/template/{datasetKey}` | Impor CSV/XLSX kanonik & unduh template per dataset |
| `GET/POST` | `approvals`, `approvals/{id}`, `approvals/{id}/{preview,approve,reject}` | Persetujuan pengajuan data (fondasi backend) |
| `GET` | `submissions`, `submissions/summary`, `submissions/{id}`, `submissions/{id}/records` | Riwayat pengajuan & detail baris impor |
| `GET/POST/PUT` | `operators`, `operators/{id}/{suspend,activate,reset-password,reset-2fa}` | Manajemen akun operator (pencabutan token & trusted device otomatis) |
| `GET/DELETE` | `audit-logs`, `audit-logs/{auditLog}` | Penelusuran & pemeliharaan audit log |
| `GET` | `export/datasets`, `export/{datasetId}/preview`, `export/{datasetId}` | Pratinjau & ekspor dataset |
| `GET` | `gis/{kabupaten,kecamatan,desa,search}` | Endpoint GIS panel administrator |

---

## 3. Struktur Basis Data Multi-Skema & Geospasial

Basis data `bentang_lampung` berjalan pada **PostgreSQL `15–17`** (referensi: `17.10`) dengan ekstensi wajib **`postgis` (`3.x`, referensi `3.6.2`)** dan **`uuid-ossp`**. Total `170` tabel fisik terbagi atas `70` tabel aktif/pendukung dan `100` tabel historis (*legacy*/kosong) pada 5 skema:

| Skema | Tabel Aktif / Total | Peran & Tabel Inti |
|---|---|---|
| **`master_data`** | `4` / `5` | Hierarki 3NF: `provinsi` (`1`), `kabupaten` (`15`), `kecamatan` (`229`), `desa` (`2.630`). Keempatnya memiliki `geometry(MultiPolygon, 4326)` 100% valid; indeks GIST terpasang pada `desa`. |
| **`public`** | `8` / `55` (+ `3` view) | Layer display spasial aktif berindeks GIST (`gis_provinsi_clean`, `gis_kabupaten_clean`, `gis_kecamatan_clean`, `gis_desa_clean`), `contact_messages`, `personal_access_tokens`, `migrations`, `spatial_ref_sys`. *(Sisanya: 42 `prodeskel_*` kosong, 4 `gis_clean_*` kosong, 1 `gis_display_kecamatan` non-runtime.)* |
| **`staging`** | `4` / `4` | Pipeline *ingestion*: `ingestion_runs`, `ingestion_files`, `raw_rows` (`206.223`), `parsed_rows` (`206.223`, relasi 1:1 `UNIQUE raw_row_id`). |
| **`system`** | `19` / `19` | RBAC (`users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `operator_scopes`), keamanan (`login_log`, `audit_logs`, `mfa_challenges`, `trusted_devices`, `password_reset_tokens`), pengajuan (`data_submissions`, `data_submission_records`), serta tata kelola kanonik (`dataset_registries`, `canonical_publication_runs`, `canonical_publication_state`, `canonical_publication_datasets`, `canonical_fact_index`, `canonical_fact_provenance`). |
| **`operasional`** | `35` / `87` | **35 tabel fakta kanonik aktif** (`186.827` baris) yang seluruhnya memiliki PK `uuid`, FK `desa_id → master_data.desa (RESTRICT)`, FK `publication_run_id → canonical_publication_runs (CASCADE)`, dan constraint `UNIQUE` per run. *(Sisanya: 14 tabel Gen-1, 2 ETL lama, dan 36 tabel `v2_*` seluruhnya 0 baris.)* |

---

## 4. Setup Database & Pemisahan 4 Role PostgreSQL

Skrip SQL siap pakai tersedia di `database/scripts/security/` untuk menerapkan prinsip *least privilege* pada lingkungan target:

| Role | Sifat | Database | Cakupan Hak Akses |
|---|---|---|---|
| **`postgres`** | `SUPERUSER` | Seluruh server | Administrasi DBA (`CREATE EXTENSION`, migrasi DDL, `pg_dump`/`pg_restore`). Tidak disarankan untuk runtime aplikasi. |
| **`bentang_app`** | `NOSUPERUSER` | Hanya `bentang_lampung` | Runtime Laravel & publikasi kanonik: `SELECT`-only pada `master_data.*` dan `public.gis_*_clean`; DML terbatas pada `operasional.*`, `system.*`, `staging.*` (tanpa `DELETE`), `public.{contact_messages, personal_access_tokens}`. Tanpa DDL dan tanpa `TRUNCATE`. |
| **`bentang_etl`** | `NOSUPERUSER` | Hanya `bentang_lampung` | Utilitas Python ETL (`etl/.env`): `SELECT` pada `master_data.*`, DML/TRUNCATE hanya pada `public.gis_*`, serta `INSERT` pada `system.data_submissions*`. |
| **`bentang_test_user`** | `NOSUPERUSER` | Hanya `bentang_test` | Khusus PHPUnit (`backend/.env.testing`): pemilik objek non-ekstensi di `bentang_test`, diblokir dari `bentang_lampung`. |

### Prosedur Penerapan Role (Manual oleh DBA via `psql`)

> **Status Aktual:** Pada instance pengembangan lokal default, role non-superuser di atas belum diterapkan (koneksi lokal masih menggunakan `postgres`). Jalankan langkah berikut sebelum penyerahan atau deployment produksi:

1. Masuk ke `psql` sebagai `postgres` pada database `postgres` dan jalankan skrip pembuatan role & isolasi:
   ```sql
   \i database/scripts/security/01_create_roles_and_isolation.sql
   ```
2. Tetapkan kata sandi unik dan kuat secara interaktif *(jangan menuliskan kata sandi pada file SQL)*:
   ```sql
   \password bentang_app
   \password bentang_etl
   \password bentang_test_user
   ```
3. Terapkan hak akses pada masing-masing database dan validasi secara read-only:
   ```sql
   \c bentang_lampung
   \i database/scripts/security/02_grant_bentang_lampung.sql
   \c bentang_test
   \i database/scripts/security/03_grant_bentang_test.sql
   \c bentang_lampung
   \i database/scripts/security/04_verify_privileges_readonly.sql
   ```
4. Sesuaikan `DB_USERNAME` / `DB_USER` dan password pada `backend/.env` (`bentang_app`), `etl/.env` (`bentang_etl`), serta `backend/.env.testing` (`bentang_test_user`), lalu restart backend.

---

## 5. Konfigurasi Environment (Backend, Testing, Frontend, ETL)

Seluruh file `.env` aktual dikecualikan melalui `.gitignore`. Salin template `.env.example` masing-masing direktori dan isi nilai sesuai lingkungan target.

### Backend (`backend/.env.example`) & Testing (`backend/.env.testing.example`)

| Variabel | Fungsi | Contoh Nonrahasia | Status |
|---|---|---|---|
| `APP_ENV`, `APP_DEBUG`, `APP_URL`, `APP_KEY` | Identitas runtime & kunci enkripsi (`php artisan key:generate`) | `local`, `true`, `http://127.0.0.1:8000` | Wajib |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Koneksi PostgreSQL + PostGIS (`bentang_lampung` / `bentang_test`) | `pgsql`, `127.0.0.1`, `5432`, `bentang_lampung`, `bentang_app` | Wajib |
| `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS` | Integrasi SPA, CORS, & cookie stateful Sanctum | `http://localhost:5173` | Wajib |
| `SESSION_DRIVER`, `SESSION_SECURE_COOKIE`, `SESSION_SAME_SITE` | Pengaturan cookie sesi (`true` pada HTTPS produksi) | `file`, `false` (lokal) / `true` (HTTPS), `lax` | Wajib |
| `AUTH_ENFORCE_MFA` | Mewajibkan MFA pada autentikasi administrator | `true` | Wajib |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` | SMTP untuk Email OTP MFA, reset sandi, & balasan kontak | `smtp`, `127.0.0.1`, `2525` | Wajib untuk email |
| `WEBGIS_CANONICAL_ENABLED`, `PRODESKEL_RAW_PATH`, `PUBLIC_GUIDE_PDF_PATH` | Feature flag kanonik & override path berkas lokal | `true`, `../datalampung/raw` | Opsional |
| `TESTING_ALLOWED_DB_HOSTS` | Daftar host testing yang diizinkan fail-safe `TestCase.php` | `127.0.0.1,localhost` | Opsional |

### Frontend (`frontend/.env.example`) & ETL (`etl/.env.example`)

> Variabel `VITE_*` dikompilasi ke bundle browser publik—jangan pernah menyimpan rahasia/token pada `frontend/.env`.

| File | Variabel | Fungsi | Contoh | Status |
|---|---|---|---|---|
| `frontend/.env` | `VITE_API_BASE_URL` | Path/URL API backend (`/api/v1` dengan Vite proxy) | `/api/v1` | Wajib |
| `frontend/.env` | `VITE_WEBGIS_CANONICAL_ENABLED`, `VITE_PETA_WILAYAH_CANONICAL_ENABLED`, `VITE_DASHBOARD_CANONICAL_ENABLED` | Mengaktifkan mode data kanonik di SPA | `true` | Wajib |
| `frontend/.env` | `VITE_MAP_TILE_URL`, `VITE_MAP_DEFAULT_CENTER_LAT`, `VITE_MAP_DEFAULT_CENTER_LNG`, `VITE_MAP_DEFAULT_ZOOM` | Konfigurasi tile peta dan titik pusat Lampung | `-4.85`, `105.0`, `8` | Opsional |
| `etl/.env` | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Koneksi PostgreSQL untuk skrip Python di `etl/` | `127.0.0.1`, `5432`, `bentang_lampung`, `bentang_etl` | Wajib saat menjalankan ETL |

---

## 6. Instalasi Mesin Baru & Pipeline Dataset

1. **Siapkan database dan ekstensi sebagai `postgres`:**
   ```sql
   CREATE DATABASE bentang_lampung;
   \c bentang_lampung
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS postgis;

   CREATE DATABASE bentang_test;
   \c bentang_test
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
2. **Jalankan migrasi Laravel:**
   ```bash
   cd backend
   php artisan migrate
   ```
   *(Migrasi membentuk 5 skema, tabel, view `public.dataset_registries`, dan mengisi `system.dataset_registries`, namun belum mengisi data batas wilayah maupun statistik Prodeskel.)*
3. **Muat Master Wilayah & Poligon Spasial Lampung:** Muat data batas administrasi resmi Provinsi Lampung (`1` provinsi, `15` kabupaten/kota, `229` kecamatan, `2.630` desa/kelurahan, SRID `4326`) ke `master_data.*` dan `public.gis_*_clean` dari paket data terotorisasi atau arsip dump yang telah disanitasi.
   - *Catatan:* Berkas `datalampung/database/master_desa.sql` berformat arsip biner PostgreSQL (`PGDMP`), bukan SQL teks biasa, dan memuat tabel datar `master_data.wilayah` se-Indonesia (`91.599` baris) yang memerlukan `pg_restore` ke skema sementara serta penyaringan kode `18*`.
4. **Jalankan Ingestion & Publikasi Prodeskel:** Letakkan berkas sumber pada `PRODESKEL_RAW_PATH` (default `../datalampung/raw`), pastikan Python 3 + `xlrd` tersedia di `PATH`, lalu jalankan:
   ```bash
   php artisan data:ingest-prodeskel --dry-run
   php artisan data:ingest-prodeskel
   php artisan data:publish-canonical
   ```
5. **Buat Akun Administrator:**
   ```bash
   php artisan bentang:create-admin
   ```
   *(Atau melalui `AdminUserSeeder` dengan memasok `ADMIN_EMAIL` dan `ADMIN_PASSWORD` sementara via environment variable; akun akan diwajibkan mengganti sandi saat login pertama.)*
6. **Terapkan Role Least-Privilege** (`database/scripts/security/01..04*.sql`) lalu arahkan `.env` ke role non-superuser.

---

## 7. Persiapan Deployment Produksi

> **Catatan Status:** Konfigurasi produksi di bawah merupakan **panduan persiapan deployment** yang belum dijalankan maupun diuji langsung pada server produksi instansi. Lakukan verifikasi penuh pada lingkungan staging/UAT terlebih dahulu.

### Kebutuhan Server Disarankan

| Komponen | Spesifikasi Minimum |
|---|---|
| OS & Web Server | Ubuntu `22.04`/`24.04` LTS atau Rocky Linux `9`, Nginx `>= 1.22` dengan HTTPS/TLS |
| Backend Runtime | PHP-FPM `8.3`/`8.4` (`pdo_pgsql`, `pgsql`, `intl`, `mbstring`, `xml`, `zip`, `opcache`, `fileinfo`) |
| Database Server | PostgreSQL `16`/`17` + PostGIS `3.4+` + `uuid-ossp` |
| Build & Queue | Node.js `20+` (saat build `frontend/dist`), Supervisor/Systemd untuk `php artisan queue:work` |
| Penyimpanan | Minimal 20 GB SSD (database ~1 GB, log harian, rotasi backup `-Fc`) |

### Langkah Build & Optimasi Produksi

```bash
# Backend
cd backend
composer install --no-dev --optimize-autoloader
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link

# Frontend (menghasilkan frontend/dist/ tanpa sourcemap)
cd ../frontend
npm ci
npm run build
```

Pastikan pada `backend/.env` produksi: `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax`, `AUTH_ENFORCE_MFA=true`, `LOG_STACK=daily`, `LOG_LEVEL=warning`, serta `APP_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, dan `SANCTUM_STATEFUL_DOMAINS` seragam pada domain HTTPS yang sama (single-domain reverse proxy Nginx meneruskan `/api`, `/sanctum`, dan `/up` ke `backend/public/index.php` dan menyajikan `frontend/dist/` untuk `/`).

---

## 8. Troubleshooting, Pemeliharaan & Serah Terima

### Troubleshooting Umum

| Gejala | Penyebab Umum | Solusi |
|---|---|---|
| `HTTP 419 CSRF token mismatch` saat login | `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`, atau `SESSION_DOMAIN` tidak cocok dengan host browser; atau `SESSION_SECURE_COOKIE=true` di HTTP lokal. | Samakan host/port di `backend/.env`, set `SESSION_SECURE_COOKIE=false` hanya di HTTP lokal, jalankan `php artisan config:clear`. |
| `SQLSTATE[08006] password authentication failed` | Password role tidak sinkron atau karakter spesial (`#`) tidak dikutip. | Bungkus nilai `DB_PASSWORD` dengan tanda kutip `"..."` di `.env` dan restart backend. |
| `Fail-safe testing aktif` saat PHPUnit | `backend/.env.testing` belum diset atau mengarah ke `bentang_lampung`. | Lengkapi `backend/.env.testing` dari `.env.testing.example` dengan target `bentang_test` dan role `bentang_test_user`. |
| `The "intl" PHP extension is required` | Ekstensi `php_intl` belum aktif pada `php.ini`. | Aktifkan `extension=intl` (Windows) atau pasang `php8.4-intl` (Linux). |
| Email OTP / Reset Password gagal (`HTTP 503`) | Kredensial SMTP tidak valid atau port terblokir firewall. | Periksa `backend/storage/logs/laravel.log` dan verifikasi konfigurasi `MAIL_*`. |
| Ingestion `.xls` gagal | `python` tidak tersedia di `PATH` atau paket `xlrd` belum terpasang. | Pasang Python 3 dan `pip install xlrd`. |

### Pemeliharaan Rutin & Kebijakan Backup

- **Backup & Restore:** Jadwalkan `pg_dump -Fc` harian di luar repository Git (retensi lokal 14 hari + salinan off-site terenkripsi) dan lakukan uji restore berkala ke database scratch. Prosedur lengkap tersedia pada [database/backups/README.md](../database/backups/README.md).
- **Kebijakan Dataset & Backup Sensitif:** Backup mentah (`*.dump`, `*.sql`) memuat akun pengguna & hash kredensial sehingga dilarang masuk Git. Dataset mentah Prodeskel dan batas wilayah (`datalampung/`) didistribusikan terpisah melalui kanal internal instansi hingga izin redistribusi publik terverifikasi.

### Checklist Serah Terima Instansi

- [ ] Akses repository GitHub diserahkan/ditransfer ke akun resmi instansi.
- [ ] Seluruh kredensial awal (PostgreSQL, akun administrator, SMTP) telah dirotasi ke kredensial resmi instansi.
- [ ] Pemisahan 4 role PostgreSQL (`database/scripts/security/01..04*.sql`) telah diterapkan dan diverifikasi via metadata read-only.
- [ ] MFA (`AUTH_ENFORCE_MFA=true`) aktif pada seluruh akun administrator.
- [ ] Kebijakan penyimpanan, hak distribusi dataset (`datalampung/`), dan lisensi source code telah ditetapkan secara resmi.
- [ ] Backup awal format `-Fc` telah dibuat, diverifikasi checksum & TOC, serta disimpan di luar Git.

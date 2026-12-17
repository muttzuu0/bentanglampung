<div align="center">

<img src="frontend/public/logo-bentang-lampung.png" alt="Logo Bentang Lampung" width="96" />

# Bentang Lampung

**Sistem WebGIS & Analitik Geospasial Kewilayahan Provinsi Lampung**

Mengintegrasikan data statistik Profil Desa dan Kelurahan (Prodeskel) dengan batas administratif geospasial Provinsi Lampung hingga tingkat desa/kelurahan, dikembangkan dalam konteks pengelolaan informasi kewilayahan pada **Dinas Komunikasi, Informatika, dan Statistik Provinsi Lampung**.

![PHP](https://img.shields.io/badge/PHP-%5E8.3-777BB4?style=flat-square&logo=php&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-13.x-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=0B1220)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%20%2B%20PostGIS-15--17%20%7C%203.x-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet&logoColor=white)

[Preview](#application-preview) · [Overview](#overview) · [Features](#key-features) · [Architecture](#system-architecture) · [Testing](#testing--quality-assurance) · [Getting Started](#getting-started) · [Docs](docs/TECHNICAL_GUIDE.md)

</div>

---

## Application Preview

> Tangkapan layar berikut diambil langsung dari aplikasi aktual yang berjalan pada lingkungan lokal (`localhost`, resolusi `1440×900`, `16 Desember 2026`) menggunakan data basis data kanonik aktual tanpa rekayasa mockup. *(Tangkapan layar panel administrator tidak disertakan karena memerlukan sesi autentikasi MFA, dan rekaman GIF demo belum tersedia karena keterbatasan encoder `ffmpeg` lokal.)*

<p align="center">
  <img src="docs/assets/screenshots/01-landing-page.png" alt="Landing Page Bentang Lampung" width="100%" />
  <br />
  <em>Landing Page portal publik Bentang Lampung dengan pencarian wilayah dan navigasi cepat ke peta interaktif.</em>
</p>

| Peta Administrasi Interaktif (`/peta/wilayah`) | Peta Tematik WebGIS (`/peta/webgis`) |
| :---: | :---: |
| <img src="docs/assets/screenshots/02-peta-wilayah.png" alt="Peta Administrasi Provinsi Lampung" width="100%" /> | <img src="docs/assets/screenshots/03-peta-webgis-tematik.png" alt="Peta Tematik Choropleth WebGIS" width="100%" /> |
| *Navigasi batas administrasi 15 kabupaten/kota hingga 2.630 desa berbasis PostGIS.* | *Visualisasi choropleth 5 kelas untuk 35 dataset kanonik lengkap dengan ringkasan indikator.* |

| Profil & Statistik Wilayah (`/wilayah/bandarlampung`) | Analitik Distribusi & Peringkat Wilayah (`/peta/webgis`) |
| :---: | :---: |
| <img src="docs/assets/screenshots/04-informasi-wilayah.png" alt="Profil Wilayah Kota Bandar Lampung" width="100%" /> | <img src="docs/assets/screenshots/05-analitik-webgis.png" alt="Analitik Distribusi dan Peringkat Kabupaten" width="100%" /> |
| *Profil wilayah terpadu dengan luas geodesik PostGIS (`172,19 km²`) dan agregasi statistik kanonik.* | *Grafik distribusi kelas wilayah dan perbandingan 10 kabupaten/kota tertinggi secara interaktif.* |

---

## Overview

**Bentang Lampung** (*Basis Data, Eksplorasi, Navigasi, dan Analitik Terpadu Geospasial Lampung*) menyatukan data statistik desa/kelurahan (Prodeskel) dengan poligon batas administratif Provinsi Lampung dalam satu aplikasi WebGIS. Masyarakat dapat mengeksplorasi peta batas wilayah, indikator tematik, dan profil daerah secara terbuka, sementara administrator instansi mengelola pembaruan dataset, validasi data, pesan publik, dan audit aktivitas melalui panel terproteksi.

---

## System Highlights

Data terverifikasi langsung dari basis data aktual `bentang_lampung` (`16 Desember 2026`):

| Cakupan | Nilai Terverifikasi |
|---|---|
| Hierarki Wilayah Administratif (`master_data`) | **1** Provinsi · **15** Kabupaten/Kota · **229** Kecamatan · **2.630** Desa/Kelurahan (`0` orphan) |
| Geometri Spasial PostGIS (`EPSG:4326`) | **100% valid** (`0` null, `0` empty/invalid pada `5.750` poligon aktif; GIST index pada layer WebGIS) |
| Dataset Kanonik Aktif (`operasional.*`) | **35** dataset siap publik *(dari 43 definisi terdaftar)* lintas 6 kategori presentasi |
| Total Fakta Terpublikasi | **186.827** baris fakta kanonik terindeks dengan keterlacakan *row-level provenance* |

---

## Key Features

- **Public Portal:** Landing page & panduan publik PDF, peta batas administrasi interaktif (`/peta/wilayah`) dengan pencarian wilayah, peta tematik *choropleth* & grafik analitik (`/peta/webgis`), profil & statistik wilayah (`/wilayah/:id`), ekspor CSV publik, serta formulir kontak masyarakat.
- **Administration Portal:** Autentikasi SPA cookie *Laravel Sanctum* + MFA (**TOTP** & **Email OTP** + *trusted devices*), dashboard KPI & kesiapan dataset (`/admin/dashboard`), katalog & CRUD penampil dataset (`/admin/data`), impor/ekspor CSV & XLSX (`/admin/pembaruan`, `/admin/export`), manajemen pesan publik (`/admin/pesan`), dan audit log (`/admin/audit-log`). *(Fondasi endpoint multi-operator & approval tersedia di backend; antarmuka aktif terkonsolidasi untuk `SUPER_ADMIN`.)*
- **Data Processing & Geospatial:** Pipeline *staging → canonical publication* berbasis Artisan (`data:ingest-prodeskel`, `data:publish-canonical`) dengan verifikasi SHA-256, deduplikasi *natural key*, pergantian versi atomik (`canonical_publication_state`), serta utilitas Python ETL/GIS (`etl/`).

---

## System Architecture

```mermaid
flowchart LR
    User["Pengguna Publik & Admin\n(Browser)"] --> SPA["Frontend SPA\nReact 19 + TypeScript + Vite\nLeaflet / Recharts"]
    SPA -->|"REST JSON + Sanctum CSRF\n(/api/v1, /sanctum)"| API["Backend API\nLaravel 13 (PHP 8.3+)\nRBAC · MFA · Canonical Query"]
    API --> DB[("PostgreSQL 17 + PostGIS 3.6\n5 Skema: master_data, public,\nstaging, system, operasional")]
    Pipeline["Artisan Pipeline & Python ETL\n(Ingestion · Publication · GIS)"] --> DB
```

Backend memisahkan akses publik (`/api/v1/public/*`) dan administrator (`/api/v1/admin/*`), mengagregasi fakta tingkat desa melalui hierarki `master_data`, serta menggabungkannya dengan layer poligon berindeks GIST (`public.gis_*_clean`) sebagai GeoJSON untuk Leaflet. Rincian endpoint dan skema tersedia pada [docs/TECHNICAL_GUIDE.md](docs/TECHNICAL_GUIDE.md).

---

## Technology Stack

| Layer | Technology (Manifest / Terkunci) |
|---|---|
| **Frontend** | React `19.2.8`, TypeScript `5.7.2`, Vite `8.1.5`, Tailwind CSS `4.3.3`, React Router `8.3.0`, TanStack Query `5.101.4`, Recharts `3.10.1` |
| **Geospatial (Client)** | Leaflet `1.9.4`, React-Leaflet `5.0.0`, Simple Statistics `7.10.0` |
| **Backend** | PHP `^8.3` *(teruji `8.4.15`)*, Laravel `v13.23.0`, Laravel Sanctum `v4.3.3`, PragmaRX Google2FA `v9.0.0`, OpenSpout `v5.11.0` |
| **Database & Spasial** | PostgreSQL `15–17` *(referensi `17.10`)* + PostGIS `3.6.2` + `uuid-ossp` |
| **Data Processing** | Python `>= 3.11`, Pandas `3.0.5`, SQLAlchemy `2.0.51`, Psycopg2 `2.9.12`, OpenPyXL `3.1.5`, `xlrd` |
| **Quality Tools** | PHPUnit `12.5.33`, Laravel Pint `1.30.0`, Oxlint `1.75.0` |

---

## Testing & Quality Assurance

Ringkasan hasil pengujian aktual pada lingkungan `localhost` (`16 Desember 2026`). Rincian lengkap skenario, response time API, dan keterbatasan tersedia pada **[docs/TESTING_REPORT.md](docs/TESTING_REPORT.md)**.

| Kategori Pengujian | PASS | FAIL | NOT TESTED | Ringkasan Aktual |
|---|---:|---:|---:|---|
| Functional & Black-Box UI (Chrome CDP) | `6` | `0` | `3` | Portal publik & AuthGuard lulus; 3 modul admin menunggu login + MFA manual |
| REST API & Access Control (`/api/v1`) | `20` | `0` | `0` | 14 endpoint publik `200 OK` + 6 endpoint terproteksi menolak akses (`401`) |
| Frontend Quality (`oxlint`, `tsc -b`, `vite build`) | `3` | `0` | `1` | `0` error (`8` lint warning), build `5,57 s`; belum ada unit test runner frontend |
| Responsive (Desktop, Tablet, Mobile) | `12` | `0` | `0` | `0 px` overflow horizontal di seluruh halaman dan viewport |
| Database & Geospatial (Read-Only) | `7` | `0` | `0` | Hierarki, `5.750` poligon SRID `4326`, GIST index, & publikasi kanonik valid |
| Backend PHPUnit (`47` file) | `0` | `0` | `1` | Ditahan hingga isolasi role `bentang_test_user` diterapkan pada PostgreSQL lokal |

**Lighthouse `13.8.0` (Median 3× Run, Desktop — Mode Development `vite dev` Localhost):**

| Halaman | Performance | Accessibility | Best Practices | SEO | CLS |
|---|---:|---:|---:|---:|---:|
| `/` *(Landing Page)* | `34` | `87` | `96` | `83` | `0,0033` |
| `/peta/webgis` *(WebGIS Tematik)* | `26` | `82` | `96` | `83` | `0,0159` |

> *Catatan: Skor Performance mencerminkan penyajian modul unminified `vite dev` pada localhost + tile satelit eksternal, bukan performa server produksi.*

---

## Repository Structure

```text
bentanglampung/
├── backend/       # REST API Laravel 13, 46 migrasi, layanan kanonik, Artisan CLI & 47 tes PHPUnit
├── frontend/      # SPA React 19 + TypeScript + Vite + Leaflet & aset resmi (public/)
├── database/      # Skrip SQL keamanan 4 role (scripts/security/), utilitas GIS & panduan backup
├── datalampung/   # Direktori data mentah Prodeskel & batas wilayah (perhatikan izin distribusi)
├── etl/           # Modul & skrip utilitas Python ETL/GIS (konfigurasi via etl/.env)
├── docs/          # TECHNICAL_GUIDE.md, TESTING_REPORT.md, & assets/screenshots/
└── README.md
```

---

## Getting Started

**Prasyarat:** PHP `>= 8.3` (`pdo_pgsql`, `pgsql`, `intl`, `mbstring`, `xml`, `zip`), Composer `>= 2.7`, Node.js `>= 20 LTS`, PostgreSQL `15–17` + PostGIS `3.x` + `uuid-ossp`, serta Python `>= 3.11` (`xlrd` untuk ingestion `.xls`).

```bash
# 1. Clone repository
git clone https://github.com/muttzuu0/bentanglampung.git
cd bentanglampung

# 2. Instalasi dependency & environment
cd backend && composer install && cp .env.example .env && php artisan key:generate
cd ../frontend && npm install && cp .env.example .env
```

```bash
# 3. Setelah database bentang_lampung (+ ekstensi postgis & uuid-ossp) siap:
cd ../backend
php artisan migrate
php artisan bentang:create-admin

# 4. Jalankan backend & frontend pada dua terminal terpisah
php artisan serve --host=127.0.0.1 --port=8000   # Terminal 1
cd ../frontend && npm run dev                    # Terminal 2 -> http://localhost:5173
```

> `php artisan migrate` membangun struktur skema tanpa mengisi data batas wilayah maupun Prodeskel. Panduan lengkap setup database, pemisahan 4 role *least privilege*, ingestion dataset, deployment produksi, dan backup tersedia pada **[docs/TECHNICAL_GUIDE.md](docs/TECHNICAL_GUIDE.md)** serta **[database/backups/README.md](database/backups/README.md)**.

---

## Project Status

- **Terimplementasi & Terverifikasi Lokal:** Portal publik WebGIS, 35 dataset kanonik aktif, 4 tingkat batas administrasi Provinsi Lampung, panel administrator lengkap dengan MFA, serta build produksi frontend.
- **Belum Selesai / Keterbatasan:** `7` dataset pada katalog (`keuangan_apbdesa` dan `6` kelembagaan desa) masih menunggu verifikasi *codebook* semantik; skrip 4 role PostgreSQL (`database/scripts/security/`) siap dijalankan oleh DBA namun belum diterapkan pada instance lokal default; instalasi mesin baru memerlukan data batas wilayah dan berkas Prodeskel terpisah; serta **deployment pada server produksi instansi belum dilaksanakan maupun diuji**.

---

## Data Attribution & Acknowledgements

- **Ketentuan Penggunaan:** Hak cipta kode sumber berada pada pemilik proyek dan instansi terkait di lingkungan Pemerintah Provinsi Lampung. Repository ini belum menetapkan lisensi open-source; redistribusi kode sumber maupun data mentah memerlukan izin resmi.
- **Sumber Data & Peta Dasar:** Statistik desa/kelurahan bersumber dari Prodeskel Kementerian Dalam Negeri; batas wilayah administratif Provinsi Lampung digunakan dalam konteks pengelolaan kewilayahan daerah; peta dasar menggunakan layanan tile OpenStreetMap (`© OpenStreetMap contributors`) dan Esri World Imagery.
- **Apresiasi:** Dikembangkan untuk mendukung keterbukaan dan pengelolaan informasi kewilayahan pada **Dinas Komunikasi, Informatika, dan Statistik Provinsi Lampung**.

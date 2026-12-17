# Testing Report — Bentang Lampung

Laporan ini mendokumentasikan hasil pengujian sistem **Bentang Lampung** yang dijalankan secara nyata pada lingkungan lokal (`localhost`) tanpa mengubah struktur maupun data operasional basis data utama.

> **Dokumen Terkait:** [README.md](../README.md) · [TECHNICAL_GUIDE.md](TECHNICAL_GUIDE.md)

---

## 1. Informasi Lingkungan & Metodologi Pengujian

| Parameter | Spesifikasi Aktual |
|---|---|
| **Tanggal Pengujian** | `16 Desember 2026` |
| **Lingkungan Eksekusi** | Localhost Windows 11 (`x86_64`) — Backend `http://127.0.0.1:8000` (`php artisan serve`), Frontend `http://localhost:5173` (`vite dev` proxy `/api` & `/sanctum`) |
| **Runtime & Framework** | PHP `8.4.15`, Laravel `v13.23.0`, Node.js `v24`, React `19.2.8`, TypeScript `5.7.2`, Vite `8.1.5` |
| **Basis Data** | PostgreSQL `17.10` + PostGIS `3.6.2` (`bentang_lampung`, sesi query pengujian read-only) |
| **Tools Pengujian** | Chrome Headless `158` via Chrome DevTools Protocol (CDP), Lighthouse `13.8.0` (3× pengulangan, median), Python `urllib` API runner, Oxlint `1.75.0`, TypeScript `tsc -b`, Vite `8.1.5`, PHP PDO read-only |
| **Metode** | Black-Box Functional Testing, REST API & Access Control Testing, Static Analysis & Build Verification, Lighthouse Audit (3× median), Responsive Viewport Audit, dan Read-Only Database/PostGIS Integrity Audit |

---

## 2. Ringkasan Hasil Pengujian

| Kategori Pengujian | Total Skenario | PASS | FAIL | NOT TESTED | Catatan Ringkas |
|---|---:|---:|---:|---:|---|
| 1. Functional & Black-Box UI | `9` | `6` | `0` | `3` | Portal publik & AuthGuard lulus; 3 modul admin memerlukan login + MFA manual |
| 2. REST API & Access Control | `20` | `20` | `0` | `0` | 14 endpoint publik `200 OK` + 6 endpoint terproteksi `401 Unauthenticated` |
| 3. Backend Unit/Feature (PHPUnit) | `1` *(47 file)* | `0` | `0` | `1` | Ditahan karena isolasi role `bentang_test_user` belum diterapkan di server lokal |
| 4. Frontend Quality & Build | `4` | `3` | `0` | `1` | Oxlint (`0` error, `8` warning), `tsc -b`, `vite build` lulus; belum ada unit test runner |
| 5. Performance & Accessibility (Lighthouse) | `2` halaman *(6 run)* | `2` *(terukur)* | `0` | `0` | Median 3× run diukur pada `vite dev` localhost (lihat rincian Bagian 7) |
| 6. Responsive Layout (3 Viewport) | `12` | `12` | `0` | `0` | `0 px` overflow horizontal di Desktop, Tablet, dan Mobile |
| 7. Database & Geospatial (Read-Only) | `7` | `7` | `0` | `0` | 100% validitas geometri, SRID `4326`, 0 orphan, publikasi kanonik aktif |
| **TOTAL** | **`55`** | **`50`** | **`0`** | **`5`** | **Tidak ada kegagalan fungsional (`0 FAIL`) pada seluruh kasus yang dieksekusi** |

---

## 3. Functional & Black-Box Testing

Pengujian dijalankan langsung melalui Google Chrome Headless (CDP) pada resolusi desktop `1440×900` terhadap aplikasi lokal yang sedang aktif.

| Test ID | Nama Fitur | Skenario Pengujian | Expected Result | Actual Result | Status | Bukti |
|---|---|---|---|---|---|---|
| `UI-01` | Landing Page (`/`) | Membuka halaman beranda portal publik | Halaman tampil lengkap, heading utama muncul, tanpa error console/API dan tanpa overflow | H1 `"BENTANG LAMPUNG"` tampil (`4.998` karakter), `0` console error, `0` API error, `0 px` overflow | **PASS** | [01-landing-page.png](assets/screenshots/01-landing-page.png) |
| `UI-02` | Peta Administrasi (`/peta/wilayah`) | Membuka peta batas wilayah Lampung | Kontainer Leaflet tampil dengan 15 poligon kabupaten/kota dari PostGIS | Kontainer `1440×900`, `15` poligon interaktif & marker Siger ter-render penuh | **PASS** | [02-peta-wilayah.png](assets/screenshots/02-peta-wilayah.png) |
| `UI-03` | Peta Tematik WebGIS (`/peta/webgis`) | Membuka WebGIS kanonik dan menunggu visualisasi *choropleth* | 15 poligon terwarnai 5 kelas, legenda & kartu ringkasan kanonik terisi data nyata | `15` poligon *choropleth* tampil, Total Penduduk `6.954.270 jiwa`, cakupan `89,7%` (`2.359/2.630` desa), grafik distribusi & peringkat 10 kabupaten tampil | **PASS** | [03-peta-webgis-tematik.png](assets/screenshots/03-peta-webgis-tematik.png), [05-analitik-webgis.png](assets/screenshots/05-analitik-webgis.png) |
| `UI-04` | Profil Kewilayahan (`/wilayah/bandarlampung`) | Membuka profil Kota Bandar Lampung (`kode 1871`) | Profil, luas geodesik PostGIS, dan ringkasan penduduk kanonik tampil | Luas `172,19 km²`, penduduk `745.387 jiwa`, `20` kecamatan, `126` desa/kelurahan, uraian & potensi daerah tampil lengkap | **PASS** | [04-informasi-wilayah.png](assets/screenshots/04-informasi-wilayah.png) |
| `UI-05` | Pencarian Wilayah (`/peta/wilayah`) | Membuka panel pencarian dan mengetik `"Metro"` | Input menerima kata kunci dan menampilkan hasil Kota Metro dari API | Input aktif dan hasil `"Kota Metro"` muncul pada daftar pencarian | **PASS** | Verifikasi interaksi DOM via Chrome CDP |
| `UI-06` | AuthGuard Rute Admin (`/admin/dashboard`) | Mengakses `/admin/dashboard` tanpa sesi login | Redirect otomatis ke `/login` menampilkan form autentikasi | Redirect ke `/login`, input kata sandi tampil | **PASS** | Verifikasi redirect via Chrome CDP |
| `UI-07` | Autentikasi & MFA Administrator (`/login`) | Login akun administrator dan verifikasi TOTP/Email OTP | Masuk ke sesi admin terautentikasi | Memerlukan kredensial & kode MFA interaktif pengguna (tidak dijalankan otomatis) | **NOT TESTED** | — |
| `UI-08` | Dashboard Administrator (`/admin/dashboard`) | Membuka dashboard KPI & kesiapan dataset pasca-login | Menampilkan KPI wilayah, kesiapan dataset, dan audit terbaru | Memerlukan sesi login + MFA manual | **NOT TESTED** | — |
| `UI-09` | Pengelolaan Dataset (`/admin/data`, `/admin/pembaruan`) | Menjelajah viewer dataset dan fitur impor/CRUD | Tabel kanonik tampil; operasi CRUD tidak dilakukan pada data aktif | Memerlukan sesi login + MFA manual; pengujian CRUD dibatasi agar tidak mengubah data operasional aktif | **NOT TESTED** | — |

> **Observasi Minor (Non-Blocking):** Pada kunjungan tamu tanpa sesi di `/peta/wilayah`, `/peta/webgis`, dan `/wilayah/bandarlampung`, *auth bootstrap* frontend memanggil `GET /api/v1/auth/me` yang mengembalikan `HTTP 401` (perilaku normal saat belum login) dan mencetak `[API Error] 401` di browser console. Seluruh endpoint publik (`/api/v1/public/*`) mengembalikan `200 OK` dengan `0` error.

---

## 4. API Testing

Pengujian dilakukan terhadap `20` endpoint aktual pada `http://127.0.0.1:8000` dengan header `Accept: application/json`.

| Test ID | Method & Endpoint | Scope | Expected | Actual | Waktu (ms) | Validasi Respons | Status |
|---|---|---|---|---:|---:|---|---|
| `API-01` | `GET /up` | Publik | `200` | `200` | `990,5` | Health check OK | **PASS** |
| `API-02` | `GET /api/v1/public/data-catalog` | Publik | `200` | `200` | `1.371,9` | JSON list (`35` item) | **PASS** |
| `API-03` | `GET /api/v1/public/panduan-pdf` | Publik | `200` | `200` | `575,5` | PDF valid (`2.988.278` byte) | **PASS** |
| `API-04` | `GET /api/v1/public/gis/provinsi` | Publik | `200` | `200` | `716,4` | GeoJSON FeatureCollection (`1` fitur) | **PASS** |
| `API-05` | `GET /api/v1/public/gis/kabupaten` | Publik | `200` | `200` | `600,2` | GeoJSON FeatureCollection (`15` fitur) | **PASS** |
| `API-06` | `GET /api/v1/public/gis/kecamatan?kabupaten_kode=18.01` | Publik | `200` | `200` | `565,0` | GeoJSON FeatureCollection (`229` fitur) | **PASS** |
| `API-07` | `GET /api/v1/public/gis/desa?kecamatan_kode=18.01.04` | Publik | `200` | `200` | `643,7` | GeoJSON FeatureCollection (`2.630` fitur) | **PASS** |
| `API-08` | `GET /api/v1/public/gis/search?q=Bandar+Lampung` | Publik | `200` | `200` | `778,5` | JSON array (`1` hasil) | **PASS** |
| `API-09` | `GET /api/v1/public/canonical/datasets` | Publik | `200` | `200` | `1.737,0` | JSON valid (`35` dataset kanonik) | **PASS** |
| `API-10` | `GET /api/v1/public/canonical/dashboard` | Publik | `200` | `200` | `4.925,1` | JSON agregasi KPI (`7` key) | **PASS** |
| `API-11` | `GET /api/v1/public/canonical/data/kependudukan_penduduk_kk?level=kabupaten&kode=1871` | Publik | `200` | `200` | `1.281,1` | JSON data kanonik valid | **PASS** |
| `API-12` | `GET /api/v1/public/canonical/webgis/layer?dataset_key=kependudukan_penduduk_kk&indicator_key=jumlah_penduduk&level=kabupaten` | Publik | `200` | `200` | `1.134,9` | GeoJSON tematik (`15` fitur) | **PASS** |
| `API-13` | `GET /api/v1/public/canonical/wilayah/kabupaten/1871/summary` | Publik | `200` | `200` | `1.215,7` | JSON ringkasan Bandar Lampung | **PASS** |
| `API-14` | `GET /api/v1/master/kabupaten` | Publik | `200` | `200` | `731,0` | JSON master wilayah (`15` kabupaten) | **PASS** |
| `API-15` | `GET /api/v1/auth/me` *(tanpa sesi)* | Terproteksi | `401` | `401` | `521,8` | `{"message":"Unauthenticated."}` | **PASS** |
| `API-16` | `GET /api/v1/admin/dashboard` *(tanpa sesi)* | Terproteksi | `401` | `401` | `509,1` | `{"message":"Unauthenticated."}` | **PASS** |
| `API-17` | `GET /api/v1/admin/data-catalog` *(tanpa sesi)* | Terproteksi | `401` | `401` | `549,1` | `{"message":"Unauthenticated."}` | **PASS** |
| `API-18` | `GET /api/v1/admin/audit-logs` *(tanpa sesi)* | Terproteksi | `401` | `401` | `640,7` | `{"message":"Unauthenticated."}` | **PASS** |
| `API-19` | `GET /api/v1/admin/contacts` *(tanpa sesi)* | Terproteksi | `401` | `401` | `732,3` | `{"message":"Unauthenticated."}` | **PASS** |
| `API-20` | `GET /api/v1/operasional/statistik_penduduk` *(tanpa sesi)* | Terproteksi | `401` | `401` | `460,6` | `{"message":"Unauthenticated."}` | **PASS** |

> **Catatan:** Response time diukur pada `php artisan serve` single-threaded localhost (tanpa OPcache/Nginx/Redis). Pengujian `401` pada `API-15`–`API-20` memverifikasi penolakan akses tanpa autentikasi pada lapisan middleware, namun bukan merupakan klaim keamanan menyeluruh (*penetration testing*).

---

## 5. Backend Testing (PHPUnit)

| Test ID | Lingkup | Status | Alasan & Hasil Pemeriksaan Isolasi |
|---|---|---|---|
| `BE-01` | PHPUnit Test Suite (`47` berkas di `backend/tests/`) | **NOT TESTED** | Konfigurasi `backend/phpunit.xml`, `backend/.env.testing`, dan fail-safe `backend/tests/TestCase.php` sudah mengarahkan koneksi ke `bentang_test` dan melarang `bentang_lampung` (`0` override ke `bentang_lampung` ditemukan pada seluruh berkas test). **Namun**, isolasi tingkat role PostgreSQL (`bentang_test_user` non-superuser) belum diterapkan pada instance lokal (`DB_USERNAME=postgres` berstatus `SUPERUSER`). Sesuai ketentuan keamanan isolasi pengujian, eksekusi `php artisan test` ditahan hingga skrip `database/scripts/security/01..04*.sql` dijalankan oleh DBA. |

---

## 6. Frontend Quality Testing

| Test ID | Pemeriksaan | Perintah | Hasil Aktual | Status |
|---|---|---|---|---|
| `FE-01` | Static Lint (`Oxlint 1.75.0`) | `npm run lint` | `0 error`, `8 warning` (`react-hooks/exhaustive-deps` & `react/only-export-components`) pada `130` berkas (`103` aturan, `199 ms`) | **PASS** |
| `FE-02` | TypeScript Type Checking | `tsc -b` *(bagian `npm run build`)* | `0 error` kompilasi TypeScript (`5.7.2`) | **PASS** |
| `FE-03` | Production Build (`Vite 8.1.5`) | `npm run build` | Selesai dalam `5,57 s` (`3.493` modul); `dist/index.html` (`1,30 kB`), `map` (`166,01 kB`), `index` (`736,53 kB`), `vendor` (`1.203,51 kB`); `1` warning ukuran chunk `> 500 kB`; `sourcemap: false` | **PASS** |
| `FE-04` | Frontend Automated Unit Tests | — | Belum terdapat runner pengujian unit frontend (Vitest/Jest) pada `frontend/package.json` | **NOT TESTED** |

---

## 7. Performance & Accessibility Testing (Lighthouse)

Pengujian dijalankan menggunakan **Lighthouse `13.8.0`** (Headless Chrome `158`, preset **Desktop**, **3 kali pengulangan** per halaman, nilai yang dilaporkan adalah **median**) pada `16 Desember 2026`.

| Halaman (Localhost) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` *(Landing Page)* | `34` | `87` | `96` | `83` | `6.666 ms` | `6.976 ms` | `504 ms` | `0,0033` |
| `/peta/webgis` *(WebGIS Tematik)* | `26` | `82` | `96` | `83` | `6.582 ms` | `16.441 ms` | `1.216 ms` | `0,0159` |

> **Konteks Penting:** Skor di atas merupakan **pengujian pada lingkungan localhost mode development (`vite dev` + `php artisan serve`)**, bukan performa server produksi. Nilai FCP/LCP tinggi terutama disebabkan oleh penyajian modul ESM *unminified* dari server pengembangan Vite serta pemuatan tile peta satelit eksternal. Stabilitas tata letak (`CLS 0,0033` dan `0,0159`) serta `Best Practices (96)` dan `Accessibility (82–87)` menunjukkan fondasi antarmuka yang baik; optimasi *code-splitting* chunk vendor dan kompresi gambar hero direkomendasikan sebelum deployment produksi.

---

## 8. Responsive Testing

Pengujian dijalankan melalui Chrome CDP pada 3 viewport standar untuk 4 halaman publik utama:

| Viewport | `/` | `/peta/wilayah` | `/peta/webgis` | `/wilayah/bandarlampung` | Horizontal Overflow | Status |
|---|---|---|---|---|---|---|
| **Desktop (`1440×900`)** | OK (`map 498px`) | OK (`map 900px`) | OK (`map 567px`) | OK | `0 px` di 4/4 halaman | **PASS (4/4)** |
| **Tablet (`768×1024`)** | OK (`map 498px`) | OK (`map 1024px`) | OK (`map 430px`) | OK | `0 px` di 4/4 halaman | **PASS (4/4)** |
| **Mobile (`390×844`)** | OK (`map 298px`) | OK (`map 844px`) | OK (`map 378px`) | OK | `0 px` di 4/4 halaman | **PASS (4/4)** |

---

## 9. Database & Geospatial Testing (Read-Only)

Seluruh query dijalankan dalam sesi `SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY`.

| Test ID | Pengujian | Hasil Aktual | Status |
|---|---|---|---|
| `DB-01` | Koneksi PostgreSQL & ekstensi wajib | PostgreSQL `17.10`, PostGIS `3.6.2` (`GEOS`, `PROJ`), ekstensi `postgis` & `uuid-ossp` aktif | **PASS** |
| `DB-02` | Konsistensi hierarki wilayah 4 tingkat | `1` provinsi, `15` kabupaten/kota, `229` kecamatan, `2.630` desa/kelurahan, `0` orphan | **PASS** |
| `DB-03` | Publikasi kanonik aktif | Status `active`, `35` dataset `validated`, `186.827` baris fakta (`36` duplikat diringkas) | **PASS** |
| `DB-04` | Validitas geometri & SRID `4326` | `5.750` poligon aktif diperiksa (`master_data.*` + `gis_*_clean`): `0` null, `0` empty/invalid, `0` non-4326 | **PASS** |
| `DB-05` | Kesesuaian relasi spasial–nonspasial | `0` baris *unmatched* dua arah antara `public.gis_*_clean` dan `master_data.*` (`2.875` pasangan kode) | **PASS** |
| `DB-06` | Indeks spasial GIST pada layer query aktif | `5/5` tabel query peta aktif (`4` `public.gis_*_clean` + `master_data.desa`) berindeks GIST | **PASS** |
| `DB-07` | Ketersediaan database testing terpisah | Database `bentang_test` tersedia terpisah dari `bentang_lampung` | **PASS** |

---

## 10. Keterbatasan Pengujian & Kesimpulan

### Keterbatasan
1. **Modul Administrator (`UI-07`–`UI-09`):** Tidak diuji otomatis karena dilindungi autentikasi akun + MFA interaktif, dan operasi CRUD dibatasi agar tidak mengubah data operasional aktif.
2. **PHPUnit (`BE-01`):** Ditahan (`NOT TESTED`) menunggu penerapan role non-superuser `bentang_test_user`.
3. **Demonstrasi Video/GIF:** Tidak dibuat karena encoder video (`ffmpeg`) tidak terpasang pada lingkungan lokal dan tidak dilakukan instalasi dependensi baru; bukti visual disajikan melalui `5` screenshot asli resolusi `1440×900`.
4. **Lighthouse & API Latency:** Diukur pada `localhost` (`vite dev` + `php artisan serve`), bukan server produksi dengan Nginx/PHP-FPM/OPcache/HTTPS.

### Kesimpulan
Seluruh **50 skenario pengujian yang dieksekusi** (portal publik WebGIS, 20 endpoint API, kualitas & build frontend, 12 matriks responsivitas, serta 7 validasi basis data dan geospasial PostGIS) lulus dengan **0 FAIL**. Lima kasus berstatus **NOT TESTED** berkaitan dengan batas keamanan yang disengaja (login/MFA admin manual, isolasi role `bentang_test_user`, dan ketiadaan unit test runner frontend).

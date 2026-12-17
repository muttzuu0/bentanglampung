-- =============================================
-- SQL untuk mengisi data sample ke tabel v2 operasional
-- untuk KABUPATEN WAY KANAN (kode 1801)
-- =============================================

-- 1. Kependudukan & Sosial - Penduduk dan KK
INSERT INTO operasional.v2_sosial_penduduk_kk (desa_id, tanggal, laki_laki, perempuan, jumlah_penduduk, jumlah_kk, kepadatan, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 1500 + 500) as laki_laki,
    floor(random() * 1400 + 400) as perempuan,
    floor(random() * 2800 + 800) as jumlah_penduduk,
    floor(random() * 700 + 200) as jumlah_kk,
    round(random() * 50 + 10, 2) as kepadatan,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 2. Kependudukan & Sosial - Kesejahteraan
INSERT INTO operasional.v2_sosial_kesejahteraan (desa_id, tanggal, pra_sejahtera, sejahtera_1, sejahtera_2, sejahtera_3, sejahtera_3_plus, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 300 + 50) as pra_sejahtera,
    floor(random() * 400 + 100) as sejahtera_1,
    floor(random() * 350 + 80) as sejahtera_2,
    floor(random() * 200 + 50) as sejahtera_3,
    floor(random() * 100 + 20) as sejahtera_3_plus,
    floor(random() * 1350 + 300) as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 3. Kependudukan & Sosial - Mata Pencaharian
INSERT INTO operasional.v2_sosial_mata_pencaharian (desa_id, tanggal, mata_pencaharian, laki_laki, perempuan, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 5 = 0 THEN 'petani'
         WHEN i % 5 = 1 THEN 'pedagang'
         WHEN i % 5 = 2 THEN 'nelayan'
         WHEN i % 5 = 3 THEN 'karyawan'
         ELSE ' wiraswasta' END as mata_pencaharian,
    floor(random() * 500 + 200) as laki_laki,
    floor(random() * 300 + 100) as perempuan,
    floor(random() * 800 + 300) as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 5) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 4. Kependudukan & Sosial - Tenaga Kerja
INSERT INTO operasional.v2_sosial_tenaga_kerja (desa_id, tanggal, kategori, laki_laki, perempuan, jumlah, rasio, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 4 = 0 THEN 'bekerja_penuh'
         WHEN i % 4 = 1 THEN 'bekerja_sebagian'
         WHEN i % 4 = 2 THEN 'menganggur'
         ELSE 'sekolah' END as kategori,
    floor(random() * 600 + 200) as laki_laki,
    floor(random() * 400 + 150) as perempuan,
    floor(random() * 1000 + 300) as jumlah,
    round(random() * 1.5 + 0.5, 2) as rasio,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 4) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 5. Kependudukan & Sosial - Tingkat Pendidikan
INSERT INTO operasional.v2_sosial_tingkat_pendidikan (desa_id, tanggal, tingkat_pendidikan, laki_laki, perempuan, jumlah, rasio, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 6 = 0 THEN 'tidak_sekolah'
         WHEN i % 6 = 1 THEN 'sd'
         WHEN i % 6 = 2 THEN 'smp'
         WHEN i % 6 = 3 THEN 'sma'
         WHEN i % 6 = 4 THEN 'diploma'
         ELSE 's1' END as tingkat_pendidikan,
    floor(random() * 400 + 150) as laki_laki,
    floor(random() * 350 + 120) as perempuan,
    floor(random() * 700 + 250) as jumlah,
    round(random() * 1.2 + 0.8, 2) as rasio,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 6) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 6. Kesehatan & Sanitasi - Sanitasi
INSERT INTO operasional.v2_kesehatan_sanitasi (desa_id, tanggal, sumur_resapan_air, mck_umum, jamban_keluarga, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 200 + 50) as sumur_resapan_air,
    floor(random() * 10 + 2) as mck_umum,
    floor(random() * 500 + 150) as jamban_keluarga,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 7. Kesehatan & Sanitasi - Sumber Air
INSERT INTO operasional.v2_kesehatan_sumber_air (desa_id, tanggal, jenis_sumber_air_bersih, jumlah_unit, pemanfaat_kk, kondisi, rasio, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 3 = 0 THEN 'pdam'
         WHEN i % 3 = 1 THEN 'sumur_pribadi'
         ELSE 'mata_air' END as jenis_sumber_air_bersih,
    floor(random() * 50 + 10) as jumlah_unit,
    floor(random() * 300 + 100) as pemanfaat_kk,
    CASE WHEN i % 3 = 0 THEN 'baik'
         WHEN i % 3 = 1 THEN 'sedang'
         ELSE 'kurang' END as kondisi,
    round(random() * 0.5 + 0.5, 2) as rasio,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 3) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 8. Kesehatan & Sanitasi - Tenaga Medis
INSERT INTO operasional.v2_kesehatan_tenaga_medis (desa_id, tanggal, tenaga_medis, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 4 = 0 THEN 'dokter'
         WHEN i % 4 = 1 THEN 'perawat'
         WHEN i % 4 = 2 THEN 'bidan'
         ELSE 'analytical' END as tenaga_medis,
    CASE WHEN i % 4 = 0 THEN floor(random() * 3 + 1)
         WHEN i % 4 = 1 THEN floor(random() * 5 + 2)
         WHEN i % 4 = 2 THEN floor(random() * 4 + 2)
         ELSE floor(random() * 3 + 1) END as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 4) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 9. Kesehatan & Sanitasi - Prasarana
INSERT INTO operasional.v2_kesehatan_prasarana (desa_id, tanggal, prasarana, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 4 = 0 THEN 'puskesmas'
         WHEN i % 4 = 1 THEN 'klinik'
         WHEN i % 4 = 2 THEN 'posyandu'
         ELSE 'apotek' END as prasarana,
    CASE WHEN i % 4 = 0 THEN floor(random() * 2 + 1)
         WHEN i % 4 = 1 THEN floor(random() * 3 + 1)
         WHEN i % 4 = 2 THEN floor(random() * 10 + 3)
         ELSE floor(random() * 5 + 2) END as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 4) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 10. Sosial, Budaya & Politik - Partisipasi Politik
INSERT INTO operasional.v2_sosial_partisipasi_politik (desa_id, tanggal, jenis_pemilu, pemilih_perempuan, pemilih_laki_laki, jumlah_pemilih, penggunaan_hak_pilih_perempuan, penggunaan_hak_pilih_laki_laki, jumlah_penggunaan_hak_pilih, tingkat_partisipasi, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    'pilpres' as jenis_pemilu,
    floor(random() * 1000 + 400) as pemilih_perempuan,
    floor(random() * 1200 + 500) as pemilih_laki_laki,
    floor(random() * 2200 + 800) as jumlah_pemilih,
    floor(random() * 800 + 300) as penggunaan_hak_pilih_perempuan,
    floor(random() * 900 + 400) as penggunaan_hak_pilih_laki_laki,
    floor(random() * 1700 + 600) as jumlah_penggunaan_hak_pilih,
    round((floor(random() * 1700 + 600)::float / NULLIF(floor(random() * 2200 + 800), 0)) * 100, 2) as tingkat_partisipasi,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 11. Pendidikan - Sekolah
INSERT INTO operasional.v2_pendidikan_sekolah (desa_id, tanggal, jenis_sekolah, jumlah_sekolah, sekolah_negeri, sekolah_swasta, sekolah_milik_desa, pengajar, siswa, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 4 = 0 THEN 'sd'
         WHEN i % 4 = 1 THEN 'smp'
         WHEN i % 4 = 2 THEN 'sma'
         ELSE 'smk' END as jenis_sekolah,
    CASE WHEN i % 4 = 0 THEN floor(random() * 5 + 2)
         WHEN i % 4 = 1 THEN floor(random() * 3 + 1)
         WHEN i % 4 = 2 THEN floor(random() * 2 + 1)
         ELSE floor(random() * 2 + 1) END as jumlah_sekolah,
    floor(random() * 10 + 3) as sekolah_negeri,
    floor(random() * 5 + 1) as sekolah_swasta,
    CASE WHEN i % 4 = 0 THEN floor(random() * 3 + 1) ELSE 0 END as sekolah_milik_desa,
    floor(random() * 50 + 10) as pengajar,
    floor(random() * 800 + 200) as siswa,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 4) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 12. Infrastruktur & Lingkungan - Infrastruktur
INSERT INTO operasional.v2_infrastruktur_transportasi (desa_id, tanggal, kategori, indikator, nilai, satuan, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    'jalan' as kategori,
    'panjang_jalan' as indikator,
    floor(random() * 50 + 10) as nilai,
    'km' as satuan,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 13. Infrastruktur & Lingkungan - Irigasi
INSERT INTO operasional.v2_infrastruktur_irigasi (desa_id, tanggal, irigasi_primer_m, irigasi_primer_rusak_persen, irigasi_skunder_m, irigasi_skunder_rusak_persen, irigasi_tersier_m, irigasi_tersier_rusak_persen, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 5000 + 1000) as irigasi_primer_m,
    round(random() * 10, 2) as irigasi_primer_rusak_persen,
    floor(random() * 8000 + 2000) as irigasi_skunder_m,
    round(random() * 15, 2) as irigasi_skunder_rusak_persen,
    floor(random() * 12000 + 3000) as irigasi_tersier_m,
    round(random() * 20, 2) as irigasi_tersier_rusak_persen,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 14. Infrastruktur & Lingkungan - Energi
INSERT INTO operasional.v2_infrastruktur_energi (desa_id, tanggal, pln, diesel, genset, lampu_minyak, kayu_bakar, tanpa_lampu, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 300 + 100) as pln,
    floor(random() * 50 + 10) as diesel,
    floor(random() * 30 + 5) as genset,
    floor(random() * 100 + 20) as lampu_minyak,
    floor(random() * 80 + 15) as kayu_bakar,
    floor(random() * 30 + 5) as tanpa_lampu,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 15. Infrastruktur & Lingkungan - Kantor Desa
INSERT INTO operasional.v2_infrastruktur_kantor (desa_id, tanggal, kantor, kondisi, balai_desa, rudin_kades, rudin_perangkat, listrik, air_bersih, telepon, ruang_kerja, mesin_tik, meja, kursi, lemari_arsip, komputer, mesin_fax, kendaraan_dinas, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    'baik' as kantor,
    'baik' as kondisi,
    'ada' as balai_desa,
    'ada' as rudin_kades,
    'ada' as rudin_perangkat,
    'ada' as listrik,
    'ada' as air_bersih,
    'ada' as telepon,
    floor(random() * 10 + 3) as ruang_kerja,
    floor(random() * 5 + 1) as mesin_tik,
    floor(random() * 15 + 5) as meja,
    floor(random() * 20 + 8) as kursi,
    floor(random() * 5 + 2) as lemari_arsip,
    floor(random() * 8 + 3) as komputer,
    floor(random() * 3 + 1) as mesin_fax,
    floor(random() * 3 + 1) as kendaraan_dinas,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 16. Administrasi Pemerintahan - Lembaga Pemerintahan
INSERT INTO operasional.v2_pemdes_lembaga_pemerintahan (desa_id, tanggal, jumlah_aparat, jumlah_perangkat, anggota_bpd, pendidikan_kades, pendidikan_sekdes, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 10 + 3) as jumlah_aparat,
    floor(random() * 15 + 5) as jumlah_perangkat,
    floor(random() * 7 + 3) as anggota_bpd,
    's1' as pendidikan_kades,
    's1' as pendidikan_sekdes,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 17. Administrasi Pemerintahan - Lembaga Kemasyarakatan
INSERT INTO operasional.v2_pemdes_lembaga_kemasyarakatan (desa_id, tanggal, jenis_lembaga, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 5 = 0 THEN 'pkk'
         WHEN i % 5 = 1 THEN 'karang_taruna'
         WHEN i % 5 = 2 THEN 'lpmd'
         WHEN i % 5 = 3 THEN 'rukun_tetangga'
         ELSE 'organisasi_keagamaan' END as jenis_lembaga,
    CASE WHEN i % 5 = 0 THEN floor(random() * 10 + 3)
         WHEN i % 5 = 1 THEN floor(random() * 5 + 2)
         WHEN i % 5 = 2 THEN floor(random() * 3 + 1)
         WHEN i % 5 = 3 THEN floor(random() * 15 + 5)
         ELSE floor(random() * 8 + 2) END as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 5) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 18. Administrasi Pemerintahan - Lembaga Ekonomi
INSERT INTO operasional.v2_pemdes_lembaga_ekonomi (desa_id, tanggal, jenis_lembaga, jumlah, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    CASE WHEN i % 4 = 0 THEN 'bumdes'
         WHEN i % 4 = 1 THEN 'koperasi'
         WHEN i % 4 = 2 THEN 'koperasi_simpan_pinjam'
         ELSE 'bank_pemerintah' END as jenis_lembaga,
    CASE WHEN i % 4 = 0 THEN floor(random() * 2 + 1)
         WHEN i % 4 = 1 THEN floor(random() * 3 + 1)
         WHEN i % 4 = 2 THEN floor(random() * 2 + 1)
         ELSE floor(random() * 3 + 1) END as jumlah,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
CROSS JOIN generate_series(1, 4) as i
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- 19. Administrasi Pemerintahan - Lembaga Keamanan
INSERT INTO operasional.v2_pemdes_lembaga_keamanan (desa_id, tanggal, anggota_hansip, anggota_satgas, pos_kamling, kejadian_kriminal, bencana_alam, linmas, source_file, created_at, updated_at)
SELECT 
    d.id as desa_id,
    '2026-09-07' as tanggal,
    floor(random() * 30 + 10) as anggota_hansip,
    floor(random() * 15 + 5) as anggota_satgas,
    floor(random() * 10 + 3) as pos_kamling,
    floor(random() * 10 + 1) as kejadian_kriminal,
    floor(random() * 3 + 1) as bencana_alam,
    floor(random() * 20 + 5) as linmas,
    'manual_sample_2026' as source_file,
    NOW() as created_at,
    NOW() as updated_at
FROM master_data.desa d
WHERE d.kecamatan_id IN (
    SELECT id FROM master_data.kecamatan WHERE kabupaten_id = (
        SELECT id FROM master_data.kabupaten WHERE kode = '1801'
    )
);

-- =============================================
-- Verifikasi: Cek data yang telah dimasukkan
-- =============================================
SELECT 'v2_sosial_penduduk_kk' as table_name, COUNT(*) as count FROM operasional.v2_sosial_penduduk_kk
UNION ALL SELECT 'v2_sosial_kesejahteraan', COUNT(*) FROM operasional.v2_sosial_kesejahteraan
UNION ALL SELECT 'v2_sosial_mata_pencaharian', COUNT(*) FROM operasional.v2_sosial_mata_pencaharian
UNION ALL SELECT 'v2_sosial_tenaga_kerja', COUNT(*) FROM operasional.v2_sosial_tenaga_kerja
UNION ALL SELECT 'v2_sosial_tingkat_pendidikan', COUNT(*) FROM operasional.v2_sosial_tingkat_pendidikan
UNION ALL SELECT 'v2_kesehatan_sanitasi', COUNT(*) FROM operasional.v2_kesehatan_sanitasi
UNION ALL SELECT 'v2_kesehatan_sumber_air', COUNT(*) FROM operasional.v2_kesehatan_sumber_air
UNION ALL SELECT 'v2_kesehatan_tenaga_medis', COUNT(*) FROM operasional.v2_kesehatan_tenaga_medis
UNION ALL SELECT 'v2_kesehatan_prasarana', COUNT(*) FROM operasional.v2_kesehatan_prasarana
UNION ALL SELECT 'v2_sosial_partisipasi_politik', COUNT(*) FROM operasional.v2_sosial_partisipasi_politik
UNION ALL SELECT 'v2_pendidikan_sekolah', COUNT(*) FROM operasional.v2_pendidikan_sekolah
UNION ALL SELECT 'v2_infrastruktur_transportasi', COUNT(*) FROM operasional.v2_infrastruktur_transportasi
UNION ALL SELECT 'v2_infrastruktur_irigasi', COUNT(*) FROM operasional.v2_infrastruktur_irigasi
UNION ALL SELECT 'v2_infrastruktur_energi', COUNT(*) FROM operasional.v2_infrastruktur_energi
UNION ALL SELECT 'v2_infrastruktur_kantor', COUNT(*) FROM operasional.v2_infrastruktur_kantor
UNION ALL SELECT 'v2_pemdes_lembaga_pemerintahan', COUNT(*) FROM operasional.v2_pemdes_lembaga_pemerintahan
UNION ALL SELECT 'v2_pemdes_lembaga_kemasyarakatan', COUNT(*) FROM operasional.v2_pemdes_lembaga_kemasyarakatan
UNION ALL SELECT 'v2_pemdes_lembaga_ekonomi', COUNT(*) FROM operasional.v2_pemdes_lembaga_ekonomi
UNION ALL SELECT 'v2_pemdes_lembaga_keamanan', COUNT(*) FROM operasional.v2_pemdes_lembaga_keamanan;

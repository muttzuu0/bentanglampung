-- =============================================
-- Buat tabel dataset_registries di schema system
-- =============================================
CREATE TABLE IF NOT EXISTS system.dataset_registries (
    id SERIAL PRIMARY KEY,
    dataset_key VARCHAR(255) UNIQUE NOT NULL,
    table_name VARCHAR(255) NOT NULL,
    schema_name VARCHAR(100) DEFAULT 'operasional',
    type VARCHAR(50) DEFAULT 'flat',
    category VARCHAR(100),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- Insert dataset mappings ke tabel registries
-- =============================================
INSERT INTO system.dataset_registries (dataset_key, table_name, schema_name, type, category, description) VALUES
-- I. Kependudukan & Sosial
('sosial_penduduk_kk', 'v2_sosial_penduduk_kk', 'operasional', 'flat', 'Kependudukan & Sosial', 'Penduduk dan KK'),
('sosial_kesejahteraan', 'v2_sosial_kesejahteraan', 'operasional', 'flat', 'Kependudukan & Sosial', 'Kesejahteraan'),
('sosial_mata_pencaharian', 'v2_sosial_mata_pencaharian', 'operasional', 'eav', 'Kependudukan & Sosial', 'Mata Pencaharian'),
('sosial_tenaga_kerja', 'v2_sosial_tenaga_kerja', 'operasional', 'eav', 'Kependudukan & Sosial', 'Tenaga Kerja'),
('sosial_adat_istiadat', 'v2_sosial_adat_istiadat', 'operasional', 'flat', 'Kependudukan & Sosial', 'Adat Istiadat'),
('sosial_partisipasi_politik', 'v2_sosial_partisipasi_politik', 'operasional', 'flat', 'Kependudukan & Sosial', 'Partisipasi Politik'),

-- II. Kesehatan & Sanitasi
('kesehatan_prasarana', 'v2_kesehatan_prasarana', 'operasional', 'eav', 'Kesehatan & Sanitasi', 'Kesehatan (Prasarana)'),
('kesehatan_tenaga_medis', 'v2_kesehatan_tenaga_medis', 'operasional', 'eav', 'Kesehatan & Sanitasi', 'Tenaga Medis'),
('kesehatan_air_bersih_fasilitas', 'v2_infrastruktur_air_bersih', 'operasional', 'eav', 'Kesehatan & Sanitasi', 'Air Bersih (Fasilitas)'),
('kesehatan_sumber_air_pemanfaat', 'v2_kesehatan_sumber_air', 'operasional', 'eav', 'Kesehatan & Sanitasi', 'Sumber Air Bersih (Pemanfaat)'),
('kesehatan_sanitasi', 'v2_kesehatan_sanitasi', 'operasional', 'flat', 'Kesehatan & Sanitasi', 'Sanitasi'),
('kesehatan_sampah', 'v2_infrastruktur_sampah', 'operasional', 'flat', 'Kesehatan & Sanitasi', 'Sampah'),

-- III. Pendidikan
('pendidikan_jenis_sekolah', 'v2_pendidikan_sekolah', 'operasional', 'eav', 'Pendidikan', 'Pendidikan (Jenis Sekolah)'),
('pendidikan_tingkat', 'v2_sosial_tingkat_pendidikan', 'operasional', 'flat', 'Pendidikan', 'Tingkat Pendidikan'),

-- IV. Ekonomi & Produksi
('ekonomi_tanaman_pangan', 'v2_produksi_tanaman_pangan', 'operasional', 'eav', 'Ekonomi & Produksi', 'Tanaman Pangan'),
('ekonomi_perkebunan', 'v2_produksi_perkebunan', 'operasional', 'eav', 'Ekonomi & Produksi', 'Perkebunan'),
('ekonomi_buah_buahan', 'v2_produksi_buah', 'operasional', 'eav', 'Ekonomi & Produksi', 'Buah-Buahan'),
('ekonomi_peternakan', 'v2_produksi_peternakan', 'operasional', 'eav', 'Ekonomi & Produksi', 'Peternakan'),
('ekonomi_perikanan', 'v2_produksi_tangkapan', 'operasional', 'eav', 'Ekonomi & Produksi', 'Hasil Tangkapan'),

-- V. Infrastruktur & Lingkungan
('infrastruktur_transportasi', 'v2_infrastruktur_transportasi', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Transportasi'),
('infrastruktur_irigasi', 'v2_infrastruktur_irigasi', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Saluran Irigasi'),
('infrastruktur_energi', 'v2_infrastruktur_energi', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Sumber Energi'),
('infrastruktur_apbdesa', 'v2_infrastruktur_kantor', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'APBDesa'),
('infrastruktur_kantor_desa', 'v2_infrastruktur_kantor', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Kantor Desa/Kelurahan'),
('infrastruktur_jenis_tanah', 'v2_lahan_jenis', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Jenis Tanah'),
('infrastruktur_kepemilikan_hutan', 'v2_lahan_hutan', 'operasional', 'flat', 'Infrastruktur & Lingkungan', 'Kepemilikan Hutan'),

-- VI. Administrasi Pemerintahan
('pemdes_lembaga_pemerintahan', 'v2_pemdes_lembaga_pemerintahan', 'operasional', 'flat', 'Administrasi Pemerintahan', 'Lembaga Pemerintahan'),
('pemdes_lembaga_kemasyarakatan', 'v2_pemdes_lembaga_kemasyarakatan', 'operasional', 'eav', 'Administrasi Pemerintahan', 'Lembaga Kemasyarakatan'),
('pemdes_lembaga_ekonomi', 'v2_pemdes_lembaga_ekonomi', 'operasional', 'eav', 'Administrasi Pemerintahan', 'Lembaga Ekonomi'),
('pemdes_lembaga_keamanan', 'v2_pemdes_lembaga_keamanan', 'operasional', 'flat', 'Administrasi Pemerintahan', 'Lembaga Keamanan'),
('pemdes_pendidikan_aparat', 'v2_pemdes_pendidikan_aparat', 'operasional', 'flat', 'Administrasi Pemerintahan', 'Pendidikan Aparat Desa')
ON CONFLICT (dataset_key) DO UPDATE SET
    table_name = EXCLUDED.table_name,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    updated_at = CURRENT_TIMESTAMP;

-- =============================================
-- Verifikasi dataset_registries
-- =============================================
SELECT COUNT(*) as total_datasets FROM system.dataset_registries;
SELECT dataset_key, table_name, category FROM system.dataset_registries ORDER BY category;

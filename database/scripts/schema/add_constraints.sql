ALTER TABLE operasional.infrastruktur ADD CONSTRAINT unq_infrastruktur_grain UNIQUE (desa_id, kategori, indikator);
ALTER TABLE operasional.apb_desa ADD CONSTRAINT unq_apb_desa_grain UNIQUE (desa_id, tahun);
ALTER TABLE operasional.sanitasi ADD CONSTRAINT unq_sanitasi_grain UNIQUE (desa_id, indikator);
ALTER TABLE operasional.sumber_air ADD CONSTRAINT unq_sumber_air_grain UNIQUE (desa_id, indikator);
ALTER TABLE operasional.fasilitas_kesehatan ADD CONSTRAINT unq_faskes_grain UNIQUE (desa_id, jenis);
ALTER TABLE operasional.tenaga_medis ADD CONSTRAINT unq_tenaga_medis_grain UNIQUE (desa_id, jenis);

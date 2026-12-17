INSERT INTO gis_clean_desa (id, kode, nama, kecamatan_id, kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
SELECT d.id, d.kode, d.nama, k.id, k.kode, k.nama, kab.id, kab.kode, kab.nama, p.id, p.kode, p.nama, ST_Multi(ST_Buffer(ST_MakeValid(d.geometry), 0))
FROM master_data.desa d
JOIN master_data.kecamatan k ON d.kecamatan_id = k.id
JOIN master_data.kabupaten kab ON k.kabupaten_id = kab.id
JOIN master_data.provinsi p ON kab.provinsi_id = p.id;

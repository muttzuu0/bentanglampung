"""
Schema definitions for Master Wilayah.
"""
WILAYAH_SCHEMA = {
    "DATASET_NAME": "Master Wilayah",
    "DESCRIPTION": "Data Administratif Desa dan Kelurahan dari Prodeskel",
    "SOURCE": "datalampung/raw/Administratif/Desa_Kelurahan.xls",
    "TARGET_SCHEMA": "master_data",
    "TARGET_TABLE": "wilayah",
    "PRIMARY_KEY": "kode",
    "FOREIGN_KEYS": [],
    "UPSERT_KEYS": ["kode"],
    "EXPECTED_COLUMN_COUNT": 12,
    "EXPECTED_COLUMNS": [
        'Provinsi', 'Kabupaten/Kota', 'Kecamatan', 'Status', 
        'Desa/Kelurahan', 'Desa/Kelurahan Terluar', 'Tipologi', 
        'Luas (Ha)', 'Koordinat Bujur', 'Koordinat Lintang', 
        'Ketinggian DPL (M)', 'Lokasi'
    ],
    "COLUMN_MAPPING": {
        'Desa/Kelurahan': 'nama',
        'Kabupaten/Kota': 'kabupaten',
        'Kecamatan': 'kecamatan',
        'Tipologi': 'tipologi',
        'Luas (Ha)': 'luas_ha',
        'Ketinggian DPL (M)': 'ketinggian_dpl',
        'Status': 'status',
        'Koordinat Lintang': 'latitude',
        'Koordinat Bujur': 'longitude'
    },
    "NUMERIC_COLUMNS": ['luas_ha', 'ketinggian_dpl', 'latitude', 'longitude'],
    "DATE_COLUMNS": [],
    "GEOMETRY_COLUMNS": ['geometry'],
    "SRID": 4326,
    "GEOMETRY_TYPE": "MultiPolygon",
    "NULLABLE_COLUMNS": ['icon', 'tipologi', 'luas_ha', 'ketinggian_dpl', 'geometry', 'latitude', 'longitude']
}

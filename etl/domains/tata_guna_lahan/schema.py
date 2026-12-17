"""
Schema definitions for Tata_Guna_Lahan.
"""
# We define a generic schema. For a real production run, we would map each file to a specific table.
SCHEMA_MAPPING = {
    "default": {
        "DATASET_NAME": "Tata_Guna_Lahan",
        "DESCRIPTION": "Data tata_guna_lahan dari Prodeskel",
        "SOURCE": "datalampung/raw/Tata_Guna_Lahan",
        "TARGET_SCHEMA": "tata_guna_lahan",
        "TARGET_TABLE": "data",
        "PRIMARY_KEY": "id",
        "FOREIGN_KEYS": ["kode_wilayah"],
        "UPSERT_KEYS": ["kode_wilayah"], # Assume one record per wilayah for simplicity
        "EXPECTED_COLUMN_COUNT": 3,
        "EXPECTED_COLUMNS": ["Provinsi", "Kabupaten/Kota", "Kecamatan", "Desa/Kelurahan"],
        "COLUMN_MAPPING": {
            'Desa/Kelurahan': 'nama_wilayah'
        },
        "NUMERIC_COLUMNS": [],
        "DATE_COLUMNS": [],
        "GEOMETRY_COLUMNS": [],
        "NULLABLE_COLUMNS": []
    }
}

def get_schema(source_name: str) -> dict:
    return SCHEMA_MAPPING.get("default")

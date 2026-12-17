"""
Schema definitions for Administratif.
"""
# We define a generic schema. For a real production run, we would map each file to a specific table.
SCHEMA_MAPPING = {
    "default": {
        "DATASET_NAME": "Administratif",
        "DESCRIPTION": "Data administratif dari Prodeskel",
        "SOURCE": "datalampung/raw/Administratif",
        "TARGET_SCHEMA": "administratif",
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

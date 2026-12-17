"""
Schema definitions for Produksi.
"""
"""
Schema definitions for Produksi.
"""

SCHEMA_MAPPING = {
    "Apotik Hidup.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": True,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "luas", "status": "APPROVED", "unit": "Ha", "primary_metric": False},
            "col_09": {"source_column": "col_09", "semantic_key": "hasil_panen", "status": "APPROVED", "unit": "Ton/Ha", "primary_metric": True},
        }
    },
    "Bahan Galian.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": False,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "skala_usaha", "status": "APPROVED", "unit": None, "primary_metric": False}
        }
    },
    "Buah Buahan.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": True,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "luas", "status": "APPROVED", "unit": "Ha", "primary_metric": False},
            "col_09": {"source_column": "col_09", "semantic_key": "hasil_panen", "status": "APPROVED", "unit": "Ton/Ha", "primary_metric": True},
        }
    },
    "Budi Daya Air Tawar.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": True,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "luas", "status": "APPROVED", "unit": "M2", "primary_metric": False},
            "col_09": {"source_column": "col_09", "semantic_key": "hasil_produksi", "status": "APPROVED", "unit": "Ton/Tahun", "primary_metric": True},
        }
    },
    "Hasil Hutan.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": False,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "produksi", "status": "APPROVED", "unit": None, "primary_metric": True},
        }
    },
    "Hasil Tangkapan.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": True,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "hasil_produksi", "status": "APPROVED", "unit": "Ton/Tahun", "primary_metric": True},
            "col_09": {"source_column": "col_09", "semantic_key": "nilai", "status": "APPROVED", "unit": "Rp", "primary_metric": False},
            "col_10": {"source_column": "col_10", "semantic_key": "biaya", "status": "APPROVED", "unit": "Rp", "primary_metric": False},
            "col_11": {"source_column": "col_11", "semantic_key": "keuntungan", "status": "APPROVED", "unit": "Rp", "primary_metric": False},
        }
    },
    "Perkebunan.csv": {
        "komoditas_col": "col_07",
        "approval_status": "APPROVED",
        "thematic_enabled": True,
        "metrics_map": {
            "col_08": {"source_column": "col_08", "semantic_key": "luas_negara", "status": "APPROVED", "unit": "Ha", "primary_metric": False},
            "col_09": {"source_column": "col_09", "semantic_key": "hasil_negara", "status": "APPROVED", "unit": "PENDING/UNRESOLVED", "primary_metric": False},
            "col_10": {"source_column": "col_10", "semantic_key": "luas_rakyat", "status": "APPROVED", "unit": "Ha", "primary_metric": False},
            "col_11": {"source_column": "col_11", "semantic_key": "hasil_rakyat", "status": "APPROVED", "unit": "PENDING/UNRESOLVED", "primary_metric": False},
            "col_12": {"source_column": "col_12", "semantic_key": "total_luas", "status": "APPROVED", "unit": "Ha", "primary_metric": False},
            "total_hasil": {
                "source_columns": ["col_09", "col_11"],
                "operation": "SUM",
                "semantic_key": "total_hasil_fisik",
                "status": "APPROVED",
                "unit": "Ton",
                "primary_metric": True
            },
            "col_13": {"source_column": "col_13", "semantic_key": "col_13_unresolved", "status": "UNRESOLVED", "unit": None, "primary_metric": False},
            "col_14": {"source_column": "col_14", "semantic_key": "col_14_unresolved", "status": "UNRESOLVED", "unit": None, "primary_metric": False},
            "col_15": {"source_column": "col_15", "semantic_key": "col_15_unresolved", "status": "UNRESOLVED", "unit": None, "primary_metric": False},
        }
    },
    "Peternakan.csv": {
        "komoditas_col": "col_08",
        "approval_status": "APPROVED",
        "thematic_enabled": False,
        "metrics_map": {
            "col_07": {"source_column": "col_07", "semantic_key": "col_07_unresolved", "status": "UNRESOLVED", "unit": None, "primary_metric": False},
            "col_09": {"source_column": "col_09", "semantic_key": "hasil_produksi", "status": "APPROVED", "unit": None, "primary_metric": True},
        }
    },
    "Tanaman Pangan.csv": {
        "komoditas_col": "col_07",
        "approval_status": "PROVEN",
        "thematic_enabled": True,
        "metrics_map": {
            "luas_lahan": {"source_column": "col_08", "semantic_key": "luas_lahan", "status": "PROVEN", "unit": "Ha", "primary_metric": False},
            "hasil_panen": {"source_column": "col_09", "semantic_key": "hasil_panen", "status": "PROVEN", "unit": "Ton", "primary_metric": True},
            "nilai": {"source_column": "col_10", "semantic_key": "nilai", "status": "PROVEN", "unit": "Rp", "primary_metric": False},
            "biaya": {"source_column": "col_11", "semantic_key": "biaya", "status": "PROVEN", "unit": "Rp", "primary_metric": False},
            "keuntungan": {"source_column": "col_12", "semantic_key": "keuntungan", "status": "PROVEN", "unit": "Rp", "primary_metric": False},
        }
    }
}

def get_schema(source_name: str) -> dict:
    # Match the source_file name to the mapping
    for key, schema in SCHEMA_MAPPING.items():
        if key in source_name:
            return schema
    return {}

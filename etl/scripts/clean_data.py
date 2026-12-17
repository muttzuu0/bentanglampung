from pathlib import Path
import sys
from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from etl.config.database import get_engine


def clean_and_transfer():
    engine = get_engine()
    # 1. Clean Desa (skip if already done/exists)
    print("Checking/Cleaning Desa...")
    
    # 3. Build Kabupaten
    print("Building Kabupaten...")
    query_kabupaten = """
    INSERT INTO gis_kabupaten_clean (id, kode, nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
    SELECT gen_random_uuid(), kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, ST_Multi(ST_Buffer(ST_MakeValid(ST_UnaryUnion(ST_Collect(geometry))), 0))
    FROM gis_kecamatan_clean
    GROUP BY kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama;
    """
    with engine.connect() as conn:
        conn.execute(text("TRUNCATE TABLE gis_kabupaten_clean;"))
        conn.execute(text(query_kabupaten))
        conn.commit()
        print("Kabupaten built.")

    # 4. Build Provinsi
    print("Building Provinsi...")
    query_provinsi = """
    INSERT INTO gis_provinsi_clean (id, kode, nama, geometry)
    SELECT gen_random_uuid(), provinsi_kode, provinsi_nama, ST_Multi(ST_Buffer(ST_MakeValid(ST_UnaryUnion(ST_Collect(geometry))), 0))
    FROM gis_kabupaten_clean
    GROUP BY provinsi_kode, provinsi_nama;
    """
    with engine.connect() as conn:
        conn.execute(text("TRUNCATE TABLE gis_provinsi_clean;"))
        conn.execute(text(query_provinsi))
        conn.commit()
        print("Provinsi built.")

if __name__ == "__main__":
    clean_and_transfer()

from pathlib import Path
import sys
from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from etl.config.database import get_engine


def fix_empty_geometry():
    engine = get_engine()
    with engine.connect() as conn:
        print("Restoring Provinsi geometry from Kabupaten...")
        query = """
        TRUNCATE TABLE gis_provinsi_clean CASCADE;
        INSERT INTO gis_provinsi_clean (id, kode, nama, geometry)
        SELECT gen_random_uuid(), provinsi_kode, provinsi_nama, ST_Multi(ST_Buffer(ST_UnaryUnion(ST_Collect(geometry)), 0))
        FROM gis_kabupaten_clean
        GROUP BY provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query))
        conn.commit()
        print("Restored successfully.")

if __name__ == "__main__":
    fix_empty_geometry()

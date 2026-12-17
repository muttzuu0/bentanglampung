from pathlib import Path
import sys
from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from etl.config.database import get_engine


def rebuild_hierarchy():
    engine = get_engine()
    with engine.connect() as conn:
        print("Rebuilding Kecamatan...")
        conn.execute(text("TRUNCATE TABLE gis_kecamatan_clean;"))
        query_kec = """
        INSERT INTO gis_kecamatan_clean (id, kode, nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
        SELECT gen_random_uuid(), kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_UnaryUnion(ST_Collect(geometry))), 3))
        FROM gis_desa_clean
        GROUP BY kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query_kec))
        conn.commit()

        print("Rebuilding Kabupaten...")
        conn.execute(text("TRUNCATE TABLE gis_kabupaten_clean;"))
        query_kab = """
        INSERT INTO gis_kabupaten_clean (id, kode, nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
        SELECT
            gen_random_uuid(),
            k.kode,
            k.nama,
            k.provinsi_id,
            p.kode,
            p.nama,
            ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_Collect(parts.geom)), 3))
        FROM master_data.kabupaten k
        JOIN master_data.provinsi p ON k.provinsi_id = p.id
        CROSS JOIN LATERAL ST_Dump(
            ST_Multi(ST_CollectionExtract(ST_MakeValid(k.geometry), 3))
        ) AS parts
        WHERE k.kode LIKE '18%'
          AND ST_Area(parts.geom) >= 0.0001
        GROUP BY k.kode, k.nama, k.provinsi_id, p.kode, p.nama;
        """
        conn.execute(text(query_kab))
        conn.commit()

        print("Rebuilding Provinsi...")
        conn.execute(text("TRUNCATE TABLE gis_provinsi_clean;"))
        query_prov = """
        INSERT INTO gis_provinsi_clean (id, kode, nama, geometry)
        SELECT gen_random_uuid(), provinsi_kode, provinsi_nama, ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_UnaryUnion(ST_Collect(geometry))), 3))
        FROM gis_kabupaten_clean
        GROUP BY provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query_prov))
        conn.commit()
        print("Hierarchy rebuilt.")

if __name__ == "__main__":
    rebuild_hierarchy()

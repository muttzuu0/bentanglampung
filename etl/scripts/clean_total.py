from pathlib import Path
import sys
from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from etl.config.database import get_engine


def clean_total_geometry():
    engine = get_engine()
    with engine.connect() as conn:
        print("Step 1: Cleaning Desa with SnapToGrid and Buffer...")
        conn.execute(text("TRUNCATE TABLE gis_desa_clean CASCADE;"))
        query_desa = """
        INSERT INTO gis_desa_clean (id, kode, nama, kecamatan_id, kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
        SELECT d.id, d.kode, d.nama, k.id, k.kode, k.nama, kab.id, kab.kode, kab.nama, p.id, p.kode, p.nama, 
               ST_Multi(ST_Buffer(ST_SnapToGrid(ST_MakeValid(d.geometry), 0.000001), 0))
        FROM master_data.desa d
        JOIN master_data.kecamatan k ON d.kecamatan_id = k.id
        JOIN master_data.kabupaten kab ON k.kabupaten_id = kab.id
        JOIN master_data.provinsi p ON kab.provinsi_id = p.id
        WHERE d.geometry IS NOT NULL;
        """
        conn.execute(text(query_desa))
        conn.commit()

        print("Step 2: Building Kecamatan with UnaryUnion and Buffer Dissolve...")
        conn.execute(text("TRUNCATE TABLE gis_kecamatan_clean CASCADE;"))
        query_kec = """
        INSERT INTO gis_kecamatan_clean (id, kode, nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
        SELECT gen_random_uuid(), kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, 
               ST_Multi(ST_Buffer(ST_UnaryUnion(ST_Collect(ST_Buffer(geometry, 0))), 0))
        FROM gis_desa_clean
        GROUP BY kecamatan_kode, kecamatan_nama, kabupaten_id, kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query_kec))
        conn.commit()

        print("Step 3: Building Kabupaten...")
        conn.execute(text("TRUNCATE TABLE gis_kabupaten_clean CASCADE;"))
        query_kab = """
        INSERT INTO gis_kabupaten_clean (id, kode, nama, provinsi_id, provinsi_kode, provinsi_nama, geometry)
        SELECT gen_random_uuid(), kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama, 
               ST_Multi(ST_Buffer(ST_UnaryUnion(ST_Collect(ST_Buffer(geometry, 0))), 0))
        FROM gis_kecamatan_clean
        GROUP BY kabupaten_kode, kabupaten_nama, provinsi_id, provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query_kab))
        conn.commit()

        print("Step 4: Building Provinsi with SimplifyPreserveTopology...")
        conn.execute(text("TRUNCATE TABLE gis_provinsi_clean CASCADE;"))
        query_prov = """
        INSERT INTO gis_provinsi_clean (id, kode, nama, geometry)
        SELECT gen_random_uuid(), provinsi_kode, provinsi_nama, 
               ST_Multi(ST_SimplifyPreserveTopology(ST_Buffer(ST_UnaryUnion(ST_Collect(ST_Buffer(geometry, 0))), 0), 0.00001))
        FROM gis_kabupaten_clean
        GROUP BY provinsi_kode, provinsi_nama;
        """
        conn.execute(text(query_prov))
        conn.commit()

        print("Verification:")
        res = conn.execute(text("SELECT nama, ST_NumGeometries(geometry), ST_NPoints(geometry) FROM gis_provinsi_clean;")).fetchone()
        print(f"Provinsi: {res[0]}, NumGeometries: {res[1]}, NPoints: {res[2]}")

if __name__ == "__main__":
    clean_total_geometry()

from pathlib import Path
import sys
from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from etl.config.database import get_engine


def filter_fragments():
    engine = get_engine()
    with engine.connect() as conn:
        print("Filtering small fragments from Provinsi...")
        # Get the largest geometry parts to remove noise
        query_filter = """
        UPDATE gis_provinsi_clean 
        SET geometry = (
            SELECT ST_Multi(ST_Union(geom))
            FROM (
                SELECT (ST_Dump(geometry)).geom as geom
                FROM gis_provinsi_clean
            ) as parts
            WHERE ST_Area(geom) > 0.05 -- Remove very small fragments (< 0.05 sq deg)
        );
        """
        conn.execute(text(query_filter))
        conn.commit()
        
        print("Verification:")
        res = conn.execute(text("SELECT ST_NumGeometries(geometry) FROM gis_provinsi_clean;")).fetchone()
        print(f"NumGeometries after filtering: {res[0]}")

if __name__ == "__main__":
    filter_fragments()

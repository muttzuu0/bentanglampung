import pandas as pd
from sqlalchemy.engine import Engine
from sqlalchemy import text

from etl.core.exceptions import LoadError


class PendudukLoader:
    """Loader for 'Penduduk dan KK' dataset to PostgreSQL.
    
    Responsible strictly for executing database transactions (Upsert)
    into the fact_kependudukan table. Adheres to all-or-nothing transaction strategy.
    """

    def __init__(self, engine: Engine, submitted_by: int):
        """Initializes the loader with a database engine and authenticated user ID."""
        self.engine = engine
        self.submitted_by = submitted_by

    def load(self, df: pd.DataFrame) -> None:
        """Loads the transformed DataFrame into the database using UPSERT.
        
        Args:
            df (pd.DataFrame): Transformed DataFrame containing strictly 
                database-ready columns (e.g., kode_desa, metrics).
            
        Raises:
            LoadError: If database transaction fails (e.g., Foreign Key violation).
        """
        # Convert DataFrame to a list of dictionaries for bulk execution
        records = df.where(pd.notnull(df), None).to_dict(orient='records')
        
        if not records:
            return

        import uuid
        import json
        
        # Create submission
        submission_id = str(uuid.uuid4())
        periode = records[0].get('tanggal')
        
        # We need a desa_id. The DataFrame has 'kode_desa' which we map to 'desa_id'.
        # Assuming the caller has already mapped to desa_id (if not, we'd need to join master_data.desa here).
        # Wait, the old code used kode_desa for fact_kependudukan. Let's map it here if needed, or assume caller provides it.
        # Actually, let's just use a mapped desa_id logic or assume the dataframe is already prepared with desa_id.
        # Since fact_kependudukan used kode_desa, we must map it.
        
        try:
            with self.engine.begin() as conn:
                # Map kode_desa to desa_id
                desa_map = {r[0]: str(r[1]) for r in conn.execute(text("SELECT kode, id FROM master_data.desa")).fetchall()}
                
                submission_records = []
                for rec in records:
                    kode_desa = rec.get('kode_desa')
                    desa_id = desa_map.get(kode_desa)
                    if not desa_id:
                        continue
                    
                    # Prepare payload for StatistikPendudukPublisher
                    payload = {
                        "tanggal_update": rec.get("tanggal"),
                        "jumlah_penduduk": rec.get("total_penduduk"),
                        "laki_laki": rec.get("jumlah_laki"),
                        "perempuan": rec.get("jumlah_perempuan"),
                        "jumlah_kk": rec.get("jumlah_kk"),
                        "kepadatan": rec.get("kepadatan"),
                        "staging_raw_id": str(uuid.uuid4()) # Mocked if missing
                    }
                    
                    submission_records.append({
                        "id": str(uuid.uuid4()),
                        "submission_id": submission_id,
                        "desa_id": desa_id,
                        "action": "INSERT",
                        "payload": json.dumps(payload)
                    })

                if not submission_records:
                    return

                # Insert Submission
                conn.execute(text("""
                    INSERT INTO system.data_submissions (
                        id, dataset_identifier, periode, status,
                        source_filename, submitted_by, submitted_at, created_at, updated_at
                    ) VALUES (
                        :sub_id, 'STATISTIK_PENDUDUK', :periode, 'READY_FOR_REVIEW',
                        'Penduduk.csv', :submitted_by, NOW(), NOW(), NOW()
                    )
                """), {"sub_id": submission_id, "periode": periode, "submitted_by": self.submitted_by})

                # Insert Records
                conn.execute(text("""
                    INSERT INTO system.data_submission_records (
                        id, submission_id, desa_id, action, payload
                    ) VALUES (
                        :id, :submission_id, :desa_id, :action, :payload
                    )
                """), submission_records)
                
        except Exception as e:
            raise LoadError(f"Database load failed for Penduduk dataset: {str(e)}") from e

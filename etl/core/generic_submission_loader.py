import pandas as pd
import uuid
import json
from typing import Callable, Dict, Any
from sqlalchemy.engine import Engine
from sqlalchemy import text

from etl.core.exceptions import LoadError

class GenericSubmissionLoader:
    """Generic loader for creating Administrator Review submissions.
    
    This loader MUST NOT write directly to operasional.* tables.
    It writes ONLY to system.data_submissions and system.data_submission_records.
    """

    def __init__(self, engine: Engine, submitted_by: int):
        self.engine = engine
        self.submitted_by = submitted_by

    def load(
        self, 
        df: pd.DataFrame, 
        dataset_identifier: str, 
        source_filename: str, 
        payload_mapper: Callable[[Dict[str, Any]], Dict[str, Any]]
    ) -> None:
        """Loads the DataFrame into the submission staging tables.
        
        Args:
            df (pd.DataFrame): Transformed DataFrame.
            dataset_identifier (str): e.g., 'KESEJAHTERAAN' or 'STATISTIK_PENDUDUK'.
            source_filename (str): Name of the uploaded file.
            payload_mapper (Callable): Function that maps a row dictionary to the publisher payload format.
            
        Raises:
            LoadError: If database transaction fails.
        """
        records = df.where(pd.notnull(df), None).to_dict(orient='records')
        
        if not records:
            return

        submission_id = str(uuid.uuid4())
        # Use first record's tanggal as periode if available, else None
        periode = records[0].get('tanggal_update') or records[0].get('tanggal')
        
        try:
            with self.engine.begin() as conn:
                # Map kode_desa to desa_id (UUID)
                desa_map = {r[0]: str(r[1]) for r in conn.execute(text("SELECT kode, id FROM master_data.desa")).fetchall()}
                
                submission_records = []
                for rec in records:
                    kode_desa = rec.get('kode_desa')
                    desa_id = desa_map.get(kode_desa)
                    if not desa_id:
                        continue
                        
                    payload = payload_mapper(rec)
                    
                    submission_records.append({
                        "id": str(uuid.uuid4()),
                        "submission_id": submission_id,
                        "desa_id": desa_id,
                        "action": "UPSERT",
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
                        :sub_id, :dataset_identifier, :periode, 'READY_FOR_REVIEW',
                        :source_filename, :submitted_by, NOW(), NOW(), NOW()
                    )
                """), {
                    "sub_id": submission_id, 
                    "dataset_identifier": dataset_identifier,
                    "periode": periode,
                    "source_filename": source_filename,
                    "submitted_by": self.submitted_by
                })

                # Insert Records
                conn.execute(text("""
                    INSERT INTO system.data_submission_records (
                        id, submission_id, desa_id, action, payload
                    ) VALUES (
                        :id, :submission_id, :desa_id, :action, :payload
                    )
                """), submission_records)
                
        except Exception as e:
            raise LoadError(f"Database load failed for generic dataset {dataset_identifier}: {str(e)}") from e

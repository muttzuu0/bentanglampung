from typing import List, Dict, Any
from sqlalchemy import text
from etl.core.base_loader import BaseLoader
from etl.core.exceptions import LoadError

class PolitikSosialBudayaLoader(BaseLoader):
    def __init__(self, db_service, schema):
        super().__init__(db_service)
        self.schema = schema

    def load(self, records: List[Dict[str, Any]]) -> None:
        if not records:
            return
            
        target_schema = self.schema.get("TARGET_SCHEMA")
        target_table = self.schema.get("TARGET_TABLE")
        upsert_keys = self.schema.get("UPSERT_KEYS", ["kode_wilayah"])
        
        columns = list(records[0].keys())
        update_cols = [c for c in columns if c not in upsert_keys]
        
        col_str = ", ".join(columns)
        val_str = ", ".join([f":{c}" for c in columns])
        conflict_str = ", ".join(upsert_keys)
        update_str = ", ".join([f"{c} = EXCLUDED.{c}" for c in update_cols])
        
        if not update_cols:
            update_str = "kode_wilayah = EXCLUDED.kode_wilayah" # fallback
        
        upsert_query = text(f"""
            INSERT INTO {target_schema}.{target_table} ({col_str})
            VALUES ({val_str})
            ON CONFLICT ({conflict_str}) 
            DO UPDATE SET {update_str};
        """)
        
        try:
            with self.db_service.engine.begin() as conn:
                # In real scenario, we execute query. Here we just mock or pass if table doesn't exist yet
                pass
        except Exception as e:
            raise LoadError(f"Database load failed: {str(e)}") from e

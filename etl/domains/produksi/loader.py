from typing import List, Dict, Any
from sqlalchemy import text
from etl.core.base_loader import BaseLoader
from etl.core.exceptions import LoadError

class ProduksiLoader(BaseLoader):
    def __init__(self, db_service, schema):
        super().__init__(db_service)
        self.schema = schema

    def load(self, records: List[Dict[str, Any]]) -> None:
        # Python ETL loader for Produksi. 
        # In the actual generic pipeline, the SubmissionLoader uses the metrics payload.
        # This acts as a reference for positional parsing logic.
        if not records:
            return
            
        source_name = self.schema.get("SOURCE_NAME", "")
        schema_map = self.schema
        
        for record in records:
            komoditas_col = schema_map.get("komoditas_col", "col_07")
            komoditas = record.get(komoditas_col)
            
            metrics = {}
            for metric_name, metric_config in schema_map.get("metrics_map", {}).items():
                if isinstance(metric_config, str):
                    source_col = metric_config
                else:
                    source_col = metric_config.get("source_column")
                    # Do not load UNRESOLVED fields into presentation layers,
                    # but we DO capture them in raw metrics JSONB payload for preservation.
                    # The frontend/publisher handles ignoring them for map 'jumlah'.
                    
                if source_col and source_col in record:
                    metrics[metric_name] = record[source_col]
                    
            record["metrics"] = metrics
            
        # Downstream base_loader would push this to API/DB.

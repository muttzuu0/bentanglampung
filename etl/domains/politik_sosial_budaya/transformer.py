import pandas as pd
from etl.core.base_transformer import BaseTransformer
from etl.core.exceptions import TransformError

class PolitikSosialBudayaTransformer(BaseTransformer):
    def __init__(self, db_service, schema):
        self.db_service = db_service
        self.schema = schema
        
    def _clean_data(self, df: pd.DataFrame) -> pd.DataFrame:
        df_clean = df.copy()
        mapping = self.schema.get("COLUMN_MAPPING", {})
        return df_clean.rename(columns=mapping)

    def _cast_types(self, df: pd.DataFrame) -> pd.DataFrame:
        for col in self.schema.get("NUMERIC_COLUMNS", []):
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')
        return df
        
    def _normalize_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        # Mock merging with master_wilayah to get kode_wilayah
        df['kode_wilayah'] = 'MOCK_KODE'
        return df

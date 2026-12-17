import pandas as pd
from typing import Dict, Any

from etl.core.base_transformer import BaseTransformer


class KesejahteraanTransformer(BaseTransformer):
    """Transformer for 'Kesejahteraan' dataset."""

    def _clean_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Removes thousand separators (dots) from metric columns."""
        metrics = ["pra_sejahtera", "sejahtera_1", "sejahtera_2", "sejahtera_3", "sejahtera_3_plus", "jumlah_kk"]
        
        for col in metrics:
            if col in df.columns:
                df[col] = df[col].astype(str).str.strip().str.replace(r'\.', '', regex=True)
                df[col] = df[col].replace("nan", None)
                df[col] = df[col].replace("", None)
        
        return df

    def _cast_types(self, df: pd.DataFrame) -> pd.DataFrame:
        """Casts string metrics to nullable integers and parses dates."""
        metrics = ["pra_sejahtera", "sejahtera_1", "sejahtera_2", "sejahtera_3", "sejahtera_3_plus", "jumlah_kk"]
        
        for col in metrics:
            if col in df.columns:
                df[col] = df[col].astype(pd.Int64Dtype())

        if "tanggal_update" in df.columns:
            df["tanggal_update"] = pd.to_datetime(df["tanggal_update"], format="%d/%m/%Y", errors="raise").dt.strftime('%Y-%m-%d')
            
        return df

    def _normalize_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Drops redundant geographic columns."""
        redundant_cols = ["provinsi", "kabupaten", "kecamatan", "status", "nama_desa"]
        
        cols_to_drop = [col for col in redundant_cols if col in df.columns]
        df_normalized = df.drop(columns=cols_to_drop)
        
        return df_normalized

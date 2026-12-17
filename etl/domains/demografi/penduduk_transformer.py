import pandas as pd

from etl.core.base_transformer import BaseTransformer


class PendudukTransformer(BaseTransformer):
    """Concrete transformer for 'Penduduk dan KK' dataset."""

    def _clean_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Removes thousand separators (dots) from metric columns."""
        metrics = ["jumlah_laki", "jumlah_perempuan", "total_penduduk", "jumlah_kk", "kepadatan"]
        
        for col in metrics:
            if col in df.columns:
                # Remove dot separators (e.g., '1.781' -> '1781')
                # Also strip any leading/trailing whitespaces
                df[col] = df[col].astype(str).str.strip().str.replace(r'\.', '', regex=True)
                
                # Convert empty strings to None/NaN to allow graceful casting
                df[col] = df[col].replace("", None)
        
        return df

    def _cast_types(self, df: pd.DataFrame) -> pd.DataFrame:
        """Casts string metrics to nullable integers and parses dates."""
        metrics = ["jumlah_laki", "jumlah_perempuan", "total_penduduk", "jumlah_kk", "kepadatan"]
        
        for col in metrics:
            if col in df.columns:
                # Int64 is Pandas nullable integer type, preventing crash on NaN
                df[col] = df[col].astype(pd.Int64Dtype())

        if "tanggal" in df.columns:
            # Parse dates explicitly. errors='raise' will throw if format is invalid
            # Since Prodeskel uses DD/MM/YYYY
            df["tanggal"] = pd.to_datetime(df["tanggal"], format="%d/%m/%Y", errors="raise")
            
        return df

    def _normalize_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Drops redundant geographic columns to preserve 3NF in Fact Table."""
        # We only need the Foreign Key (kode_desa) to link to master_data.wilayah
        redundant_cols = ["provinsi", "kabupaten", "kecamatan", "status", "nama_desa"]
        
        # Drop only if they exist in the dataframe
        cols_to_drop = [col for col in redundant_cols if col in df.columns]
        df_normalized = df.drop(columns=cols_to_drop)
        
        return df_normalized

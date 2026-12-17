from abc import ABC, abstractmethod
import pandas as pd

from etl.core.exceptions import TransformError


class BaseTransformer(ABC):
    """Abstract base class for all data transformers in the ETL pipeline.
    
    Responsible for mutating data values: cleaning, casting, parsing, 
    and normalisation. It is strictly stateless, database-agnostic, 
    and logger-agnostic.
    """

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """Executes the transformation pipeline.

        Args:
            df (pd.DataFrame): Validated DataFrame from the Validation layer.

        Returns:
            pd.DataFrame: A new DataFrame with transformed values.

        Raises:
            TransformError: If casting, parsing, or critical cleaning fails.
        """
        try:
            # Step 1: Data Cleansing & Formatting (e.g., stripping characters)
            df_cleaned = self._clean_data(df.copy())
            
            # Step 2: Casting & Parsing (e.g., str to int, date parsing)
            df_casted = self._cast_types(df_cleaned)
            
            # Step 3: Column Normalization (e.g., dropping redundant cols)
            df_normalized = self._normalize_columns(df_casted)
            
            return df_normalized
        except Exception as e:
            # Catching generic pandas/numpy casting errors and wrapping them
            raise TransformError(f"Transformation failed: {str(e)}") from e

    @abstractmethod
    def _clean_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Cleans and standardizes string formats, removes separators, etc."""
        pass

    @abstractmethod
    def _cast_types(self, df: pd.DataFrame) -> pd.DataFrame:
        """Parses dates and casts string columns to robust numerical types."""
        pass

    @abstractmethod
    def _normalize_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Drops redundant columns to prepare for relational loading."""
        pass

from abc import ABC, abstractmethod
import pandas as pd
from typing import Dict, Any

from etl.core.exceptions import ValidationError


class BaseValidator(ABC):
    """Abstract base class for all data validators in the ETL pipeline.
    
    This class defines the Template Method for validation:
    1. Apply the provided schema (reconstructing column names).
    2. Validate structural integrity.
    3. Execute concrete business validation rules defined by subclasses.
    
    It is stateless and strictly forbidden from mutating data values.
    """

    def validate(self, df: pd.DataFrame, schema: Dict[str, Any]) -> pd.DataFrame:
        """Executes the validation pipeline on the extracted DataFrame.

        Args:
            df (pd.DataFrame): The raw DataFrame from the Extractor.
            schema (Dict[str, Any]): The dataset schema dictionary containing 
                'expected_column_count' and 'columns'.

        Returns:
            pd.DataFrame: The structurally validated DataFrame with column names applied.

        Raises:
            ValidationError: If the DataFrame fails schema application or any validation rule.
        """
        if df.empty:
            raise ValidationError("Validation failed", details=[{"error": "DataFrame is empty"}])

        # Step 1: Reconstruct schema mapping (Apply column names)
        df_mapped = self._apply_schema(df, schema)

        # Step 2: Validate structural schema (e.g., ensuring columns exist)
        self._validate_schema(df_mapped, schema)

        # Step 3: Domain-specific business rules validation
        self._validate_rules(df_mapped)

        return df_mapped

    def _apply_schema(self, df: pd.DataFrame, schema: Dict[str, Any]) -> pd.DataFrame:
        """Applies logical column names to the raw DataFrame.

        This is a schema resolution step, not a data transformation step.
        It does not alter the data values.

        Args:
            df (pd.DataFrame): Raw DataFrame with integer headers.
            schema (Dict[str, Any]): The dataset metadata schema.

        Returns:
            pd.DataFrame: A new DataFrame reference with updated columns.
            
        Raises:
            ValidationError: If the raw column count does not match the schema's expected count.
        """
        expected_count = schema.get("expected_column_count")
        columns = schema.get("columns", [])

        if not expected_count or not columns:
            raise ValidationError(
                "Invalid schema definition",
                details=[{"error": "Schema must contain 'expected_column_count' and 'columns'"}]
            )

        actual_count = len(df.columns)
        if actual_count != expected_count:
            raise ValidationError(
                "Schema mismatch during extraction reconstruction",
                details=[{
                    "error": "Column count mismatch",
                    "expected": expected_count,
                    "actual": actual_count
                }]
            )

        # Create a shallow copy to prevent SettingWithCopyWarning and preserve 
        # immutability of the incoming parameter, then update columns.
        df_mapped = df.copy(deep=False)
        df_mapped.columns = columns
        return df_mapped

    def _validate_schema(self, df: pd.DataFrame, schema: Dict[str, Any]) -> None:
        """Performs base structural validation.
        
        Args:
            df (pd.DataFrame): DataFrame with column names applied.
            schema (Dict[str, Any]): The dataset metadata schema.
            
        Raises:
            ValidationError: If structural requirements are violated.
        """
        # Additional base schema validations can be added here
        # E.g., checking if all columns defined in the schema exist in the DataFrame
        missing_columns = set(schema["columns"]) - set(df.columns)
        if missing_columns:
            raise ValidationError(
                "Structural validation failed",
                details=[{"error": f"Missing expected columns: {list(missing_columns)}"}]
            )

    @abstractmethod
    def _validate_rules(self, df: pd.DataFrame) -> None:
        """Executes domain-specific business validation rules.

        Must be implemented by concrete subclasses. Subclasses should evaluate
        the DataFrame using its named columns and raise a ValidationError if 
        any business rule is violated.

        Args:
            df (pd.DataFrame): The DataFrame with applied schema columns.
            
        Raises:
            ValidationError: If any business rule is violated.
        """
        pass

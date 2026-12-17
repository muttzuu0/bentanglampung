import pandas as pd
from typing import List, Dict, Any

from etl.core.base_validator import BaseValidator
from etl.core.exceptions import ValidationError

class KesejahteraanValidator(BaseValidator):
    """Validator for 'Kesejahteraan' dataset."""

    def _validate_rules(self, df: pd.DataFrame) -> None:
        errors: List[Dict[str, Any]] = []
        
        errors.extend(self._check_geographic_completeness(df))
        errors.extend(self._check_metrics_numeric_format(df))
        errors.extend(self._check_internal_duplicates(df))
        
        if errors:
            raise ValidationError("Kesejahteraan business validation failed", details=errors)

    def _check_geographic_completeness(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        required_geo = ["provinsi", "kabupaten", "kecamatan", "status", "kode_desa", "nama_desa", "tanggal_update"]
        
        for col in required_geo:
            if col in df.columns:
                is_empty = df[col].isnull() | (df[col].astype(str).str.strip() == "")
                if is_empty.any():
                    errors.append({
                        "rule": "GeographicCompleteness",
                        "column": col,
                        "message": "Geographic anchor columns cannot be empty or null."
                    })
        return errors

    def _check_metrics_numeric_format(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        metrics = ["pra_sejahtera", "sejahtera_1", "sejahtera_2", "sejahtera_3", "sejahtera_3_plus", "jumlah_kk"]
        
        indo_num_pattern = r'^\d{1,3}(\.\d{3})*$'
        
        for col in metrics:
            if col in df.columns:
                # Null/empty is allowed for numeric metrics (converted to 0 later), 
                # but if they have a value, it must be a valid number.
                not_empty_mask = df[col].notnull() & (df[col].astype(str).str.strip() != "")
                
                series_to_check = df.loc[not_empty_mask, col].astype(str).str.strip()
                
                if not series_to_check.empty:
                    is_invalid_format = ~series_to_check.str.match(indo_num_pattern)
                    
                    if is_invalid_format.any():
                        errors.append({
                            "rule": "NumericFormatConstraint",
                            "column": col,
                            "message": "Values must represent valid numbers or be empty."
                        })
        return errors

    def _check_internal_duplicates(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        if "kode_desa" in df.columns and "tanggal_update" in df.columns:
            # Check for duplicates on (kode_desa, tanggal_update)
            duplicates = df.duplicated(subset=['kode_desa', 'tanggal_update'], keep=False)
            if duplicates.any():
                errors.append({
                    "rule": "InternalDuplicateConstraint",
                    "column": "kode_desa, tanggal_update",
                    "message": "The uploaded file contains duplicate records for the same desa and tanggal_update."
                })
        return errors

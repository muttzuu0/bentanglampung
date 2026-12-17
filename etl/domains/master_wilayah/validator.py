import pandas as pd
from typing import List, Dict, Any
from etl.core.base_validator import BaseValidator
from etl.core.exceptions import ValidationError

class WilayahValidator(BaseValidator):
    def _validate_rules(self, df: pd.DataFrame) -> None:
        errors: List[Dict[str, Any]] = []
        
        # We validate the raw columns before mapping
        required_cols = ['Provinsi', 'Kabupaten/Kota', 'Kecamatan', 'Desa/Kelurahan']
        for col in required_cols:
            if col not in df.columns:
                errors.append({"rule": "MissingColumn", "column": col, "message": f"Column {col} is missing."})
                continue
            is_empty = df[col].isnull() | (df[col].astype(str).str.strip() == "")
            if is_empty.any():
                errors.append({"rule": "NullConstraint", "column": col, "message": f"Column {col} cannot contain nulls or empty strings."})
                
        if errors:
            raise ValidationError("Master Wilayah validation failed", details=errors)

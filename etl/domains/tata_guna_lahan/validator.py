import pandas as pd
from typing import List, Dict, Any
from etl.core.base_validator import BaseValidator
from etl.core.exceptions import ValidationError

class TataGunaLahanValidator(BaseValidator):
    def _validate_rules(self, df: pd.DataFrame) -> None:
        errors = []
        if 'Desa/Kelurahan' not in df.columns:
            errors.append({"rule": "MissingColumn", "column": "Desa/Kelurahan", "message": "Missing anchor column"})
        if errors:
            raise ValidationError(f"tata_guna_lahan validation failed", details=errors)

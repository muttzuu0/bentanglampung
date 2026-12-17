from etl.core.base_validator import BaseValidator
from etl.domains.sumber_air.schema import SUMBER_AIR_SCHEMA
import pandas as pd

class SumberAirValidator(BaseValidator):
    def __init__(self):
        super().__init__(SUMBER_AIR_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "indikator"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "indikator"")
            return False
            
        return True

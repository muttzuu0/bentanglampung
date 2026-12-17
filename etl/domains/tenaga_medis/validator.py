from etl.core.base_validator import BaseValidator
from etl.domains.tenaga_medis.schema import TENAGA_MEDIS_SCHEMA
import pandas as pd

class TenagaMedisValidator(BaseValidator):
    def __init__(self):
        super().__init__(TENAGA_MEDIS_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "jenis"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "jenis"")
            return False
            
        return True

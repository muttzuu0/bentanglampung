from etl.core.base_validator import BaseValidator
from etl.domains.tenaga_kerja.schema import TENAGA_KERJA_SCHEMA
import pandas as pd

class TenagaKerjaValidator(BaseValidator):
    def __init__(self):
        super().__init__(TENAGA_KERJA_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "kategori"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "kategori"")
            return False
            
        return True

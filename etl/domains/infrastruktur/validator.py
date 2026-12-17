from etl.core.base_validator import BaseValidator
from etl.domains.infrastruktur.schema import INFRASTRUKTUR_SCHEMA
import pandas as pd

class InfrastrukturValidator(BaseValidator):
    def __init__(self):
        super().__init__(INFRASTRUKTUR_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "kategori", "indikator"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "kategori", "indikator"")
            return False
            
        return True

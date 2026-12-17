from etl.core.base_validator import BaseValidator
from etl.domains.apb_desa.schema import APB_DESA_SCHEMA
import pandas as pd

class ApbDesaValidator(BaseValidator):
    def __init__(self):
        super().__init__(APB_DESA_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "tahun"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "tahun"")
            return False
            
        return True

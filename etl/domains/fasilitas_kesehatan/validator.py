from etl.core.base_validator import BaseValidator
from etl.domains.fasilitas_kesehatan.schema import FASILITAS_KESEHATAN_SCHEMA
import pandas as pd

class FasilitasKesehatanValidator(BaseValidator):
    def __init__(self):
        super().__init__(FASILITAS_KESEHATAN_SCHEMA)
        
    def validate(self, df: pd.DataFrame) -> bool:
        if not super().validate(df):
            return False
            
        # Check internal duplicate grain
        duplicates = df.duplicated(subset=["kode_desa", "jenis"])
        if duplicates.any():
            self.errors.append("Terdapat duplikasi data pada kombinasi keys: "kode_desa", "jenis"")
            return False
            
        return True

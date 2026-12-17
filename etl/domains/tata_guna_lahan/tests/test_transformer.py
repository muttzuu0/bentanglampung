import unittest
import pandas as pd
from etl.domains.tata_guna_lahan.transformer import TataGunaLahanTransformer
from etl.domains.tata_guna_lahan.schema import get_schema

class MockDBService:
    pass

class TestTransformer(unittest.TestCase):
    def test_transform(self):
        db = MockDBService()
        schema = get_schema("dummy.xls")
        trans = TataGunaLahanTransformer(db, schema)
        df = pd.DataFrame({"Desa/Kelurahan": ["A"]})
        res = trans._normalize_columns(df)
        self.assertIn("kode_wilayah", res.columns)

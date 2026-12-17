import unittest
import pandas as pd
from etl.domains.kelembagaan.transformer import KelembagaanTransformer
from etl.domains.kelembagaan.schema import get_schema

class MockDBService:
    pass

class TestTransformer(unittest.TestCase):
    def test_transform(self):
        db = MockDBService()
        schema = get_schema("dummy.xls")
        trans = KelembagaanTransformer(db, schema)
        df = pd.DataFrame({"Desa/Kelurahan": ["A"]})
        res = trans._normalize_columns(df)
        self.assertIn("kode_wilayah", res.columns)

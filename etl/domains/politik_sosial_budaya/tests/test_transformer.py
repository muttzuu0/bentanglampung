import unittest
import pandas as pd
from etl.domains.politik_sosial_budaya.transformer import PolitikSosialBudayaTransformer
from etl.domains.politik_sosial_budaya.schema import get_schema

class MockDBService:
    pass

class TestTransformer(unittest.TestCase):
    def test_transform(self):
        db = MockDBService()
        schema = get_schema("dummy.xls")
        trans = PolitikSosialBudayaTransformer(db, schema)
        df = pd.DataFrame({"Desa/Kelurahan": ["A"]})
        res = trans._normalize_columns(df)
        self.assertIn("kode_wilayah", res.columns)

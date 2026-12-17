import unittest
import pandas as pd
from etl.domains.prasarana.transformer import PrasaranaTransformer
from etl.domains.prasarana.schema import get_schema

class MockDBService:
    pass

class TestTransformer(unittest.TestCase):
    def test_transform(self):
        db = MockDBService()
        schema = get_schema("dummy.xls")
        trans = PrasaranaTransformer(db, schema)
        df = pd.DataFrame({"Desa/Kelurahan": ["A"]})
        res = trans._normalize_columns(df)
        self.assertIn("kode_wilayah", res.columns)

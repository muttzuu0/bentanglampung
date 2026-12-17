import unittest
import pandas as pd
from etl.domains.master_wilayah.transformer import WilayahTransformer
from etl.domains.master_wilayah.schema import WILAYAH_SCHEMA

class MockDBService:
    pass

class TestWilayahTransformer(unittest.TestCase):
    def setUp(self):
        self.db = MockDBService()
        self.transformer = WilayahTransformer(self.db, WILAYAH_SCHEMA)

    def test_clean_data(self):
        df = pd.DataFrame({
            "Desa/Kelurahan": [" DESA MAJU "],
            "Kabupaten/Kota": ["KAB. LAMPUNG"],
            "Kecamatan": ["NATAR"]
        })
        res = self.transformer._clean_data(df)
        self.assertEqual(res['nama'].iloc[0], "MAJU")
        self.assertEqual(res['kabupaten'].iloc[0], "LAMPUNG")

    def test_cast_types(self):
        df = pd.DataFrame({"luas_ha": ["100.5", "invalid"]})
        res = self.transformer._cast_types(df)
        self.assertEqual(res['luas_ha'].iloc[0], 100.5)
        self.assertTrue(pd.isna(res['luas_ha'].iloc[1]))

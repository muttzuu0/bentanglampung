import unittest
import pandas as pd
from etl.domains.master_wilayah.validator import WilayahValidator
from etl.core.exceptions import ValidationError

class TestWilayahValidator(unittest.TestCase):
    def setUp(self):
        self.validator = WilayahValidator()

    def test_missing_column(self):
        df = pd.DataFrame({"Provinsi": ["LAMPUNG"], "Kabupaten/Kota": ["KAB. LAMPUNG"]})
        with self.assertRaises(ValidationError):
            self.validator.validate(df, {"columns": df.columns.tolist(), "expected_column_count": 2})

    def test_valid_data(self):
        df = pd.DataFrame({
            "Provinsi": ["LAMPUNG"], 
            "Kabupaten/Kota": ["KAB. LAMPUNG"], 
            "Kecamatan": ["NATAR"], 
            "Desa/Kelurahan": ["MAJU"]
        })
        # Mock schema structure
        schema = {"columns": df.columns.tolist(), "expected_column_count": 4}
        res = self.validator.validate(df, schema)
        self.assertFalse(res.empty)

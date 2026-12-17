import unittest
import pandas as pd
from etl.domains.administratif.validator import AdministratifValidator

class TestValidator(unittest.TestCase):
    def test_missing_column(self):
        val = AdministratifValidator()
        df = pd.DataFrame({"A": [1]})
        from etl.core.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            val.validate(df, {"columns": ["A"], "expected_column_count": 1})

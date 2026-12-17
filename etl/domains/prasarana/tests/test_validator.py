import unittest
import pandas as pd
from etl.domains.prasarana.validator import PrasaranaValidator

class TestValidator(unittest.TestCase):
    def test_missing_column(self):
        val = PrasaranaValidator()
        df = pd.DataFrame({"A": [1]})
        from etl.core.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            val.validate(df, {"columns": ["A"], "expected_column_count": 1})

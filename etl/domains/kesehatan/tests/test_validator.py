import unittest
import pandas as pd
from etl.domains.kesehatan.validator import KesehatanValidator

class TestValidator(unittest.TestCase):
    def test_missing_column(self):
        val = KesehatanValidator()
        df = pd.DataFrame({"A": [1]})
        from etl.core.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            val.validate(df, {"columns": ["A"], "expected_column_count": 1})

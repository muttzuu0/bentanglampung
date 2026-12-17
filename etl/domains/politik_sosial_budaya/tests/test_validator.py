import unittest
import pandas as pd
from etl.domains.politik_sosial_budaya.validator import PolitikSosialBudayaValidator

class TestValidator(unittest.TestCase):
    def test_missing_column(self):
        val = PolitikSosialBudayaValidator()
        df = pd.DataFrame({"A": [1]})
        from etl.core.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            val.validate(df, {"columns": ["A"], "expected_column_count": 1})

import unittest
from etl.domains.master_wilayah.schema import WILAYAH_SCHEMA

class TestSchema(unittest.TestCase):
    def test_schema_keys(self):
        self.assertIn("TARGET_TABLE", WILAYAH_SCHEMA)
        self.assertEqual(WILAYAH_SCHEMA["TARGET_TABLE"], "wilayah")

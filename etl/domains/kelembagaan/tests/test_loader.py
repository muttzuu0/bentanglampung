import unittest
from unittest.mock import MagicMock
from etl.domains.kelembagaan.loader import KelembagaanLoader
from etl.domains.kelembagaan.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = KelembagaanLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

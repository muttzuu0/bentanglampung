import unittest
from unittest.mock import MagicMock
from etl.domains.tata_guna_lahan.loader import TataGunaLahanLoader
from etl.domains.tata_guna_lahan.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = TataGunaLahanLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

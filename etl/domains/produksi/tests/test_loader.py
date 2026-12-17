import unittest
from unittest.mock import MagicMock
from etl.domains.produksi.loader import ProduksiLoader
from etl.domains.produksi.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = ProduksiLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

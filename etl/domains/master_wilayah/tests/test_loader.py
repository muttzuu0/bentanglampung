import unittest
from unittest.mock import MagicMock
from etl.domains.master_wilayah.loader import WilayahLoader
from etl.domains.master_wilayah.schema import WILAYAH_SCHEMA

class TestWilayahLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = WilayahLoader(MagicMock(), WILAYAH_SCHEMA)
        loader.load([])  # should not raise

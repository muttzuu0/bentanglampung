import unittest
from unittest.mock import MagicMock
from etl.domains.kesehatan.loader import KesehatanLoader
from etl.domains.kesehatan.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = KesehatanLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

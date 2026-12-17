import unittest
from unittest.mock import MagicMock
from etl.domains.demografi.loader import DemografiLoader
from etl.domains.demografi.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = DemografiLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

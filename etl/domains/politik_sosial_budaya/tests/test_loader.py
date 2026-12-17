import unittest
from unittest.mock import MagicMock
from etl.domains.politik_sosial_budaya.loader import PolitikSosialBudayaLoader
from etl.domains.politik_sosial_budaya.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = PolitikSosialBudayaLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

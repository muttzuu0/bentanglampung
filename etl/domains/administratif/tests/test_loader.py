import unittest
from unittest.mock import MagicMock
from etl.domains.administratif.loader import AdministratifLoader
from etl.domains.administratif.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = AdministratifLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

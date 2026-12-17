import unittest
from unittest.mock import MagicMock
from etl.domains.prasarana.loader import PrasaranaLoader
from etl.domains.prasarana.schema import get_schema

class TestLoader(unittest.TestCase):
    def test_load_empty(self):
        loader = PrasaranaLoader(MagicMock(), get_schema("dummy.xls"))
        loader.load([])

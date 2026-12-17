import unittest
from pathlib import Path
from etl.domains.politik_sosial_budaya.pipeline import create_politik_sosial_budaya_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_politik_sosial_budaya_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertIsNotNone(pipe)

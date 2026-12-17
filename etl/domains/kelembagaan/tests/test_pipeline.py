import unittest
from pathlib import Path
from etl.domains.kelembagaan.pipeline import create_kelembagaan_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_kelembagaan_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertIsNotNone(pipe)

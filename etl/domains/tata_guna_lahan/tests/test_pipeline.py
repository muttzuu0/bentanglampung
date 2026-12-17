import unittest
from pathlib import Path
from etl.domains.tata_guna_lahan.pipeline import create_tata_guna_lahan_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_tata_guna_lahan_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertIsNotNone(pipe)

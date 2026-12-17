import unittest
from pathlib import Path
from etl.domains.master_wilayah.pipeline import create_wilayah_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_wilayah_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertEqual(pipe.dataset_name, "Master Wilayah")

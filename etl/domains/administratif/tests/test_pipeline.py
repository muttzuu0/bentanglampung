import unittest
from pathlib import Path
from etl.domains.administratif.pipeline import create_administratif_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_administratif_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertIsNotNone(pipe)

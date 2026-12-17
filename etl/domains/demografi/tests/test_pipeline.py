import unittest
from pathlib import Path
from etl.domains.demografi.pipeline import create_demografi_pipeline

class TestPipeline(unittest.TestCase):
    def test_pipeline_creation(self):
        from unittest.mock import MagicMock
        pipe = create_demografi_pipeline(MagicMock(), Path("dummy.xls"))
        self.assertIsNotNone(pipe)

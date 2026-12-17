from etl.core.generic_submission_loader import GenericSubmissionLoader
from etl.domains.tenaga_kerja.validator import TenagaKerjaValidator
from etl.domains.tenaga_kerja.transformer import TenagaKerjaTransformer

class TenagaKerjaPipeline:
    def __init__(self, db_engine):
        self.db_engine = db_engine
        self.validator = TenagaKerjaValidator()
        self.transformer = TenagaKerjaTransformer()
        
    def process(self, file_path: str, run_id: str, submitted_by: int):
        loader = GenericSubmissionLoader(
            db_engine=self.db_engine,
            validator=self.validator,
            transformer=self.transformer,
            dataset_name='TENAGA_KERJA',
            batch_size=500
        )
        return loader.process_file(file_path, run_id, submitted_by)

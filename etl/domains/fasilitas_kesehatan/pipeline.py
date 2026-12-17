from etl.core.generic_submission_loader import GenericSubmissionLoader
from etl.domains.fasilitas_kesehatan.validator import FasilitasKesehatanValidator
from etl.domains.fasilitas_kesehatan.transformer import FasilitasKesehatanTransformer

class FasilitasKesehatanPipeline:
    def __init__(self, db_engine):
        self.db_engine = db_engine
        self.validator = FasilitasKesehatanValidator()
        self.transformer = FasilitasKesehatanTransformer()
        
    def process(self, file_path: str, run_id: str, submitted_by: int):
        loader = GenericSubmissionLoader(
            db_engine=self.db_engine,
            validator=self.validator,
            transformer=self.transformer,
            dataset_name='FASILITAS_KESEHATAN',
            batch_size=500
        )
        return loader.process_file(file_path, run_id, submitted_by)

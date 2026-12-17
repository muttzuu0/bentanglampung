from etl.core.generic_submission_loader import GenericSubmissionLoader
from etl.domains.sumber_air.validator import SumberAirValidator
from etl.domains.sumber_air.transformer import SumberAirTransformer

class SumberAirPipeline:
    def __init__(self, db_engine):
        self.db_engine = db_engine
        self.validator = SumberAirValidator()
        self.transformer = SumberAirTransformer()
        
    def process(self, file_path: str, run_id: str, submitted_by: int):
        loader = GenericSubmissionLoader(
            db_engine=self.db_engine,
            validator=self.validator,
            transformer=self.transformer,
            dataset_name='SUMBER_AIR',
            batch_size=500
        )
        return loader.process_file(file_path, run_id, submitted_by)

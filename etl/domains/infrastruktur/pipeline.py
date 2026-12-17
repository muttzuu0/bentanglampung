from etl.core.generic_submission_loader import GenericSubmissionLoader
from etl.domains.infrastruktur.validator import InfrastrukturValidator
from etl.domains.infrastruktur.transformer import InfrastrukturTransformer

class InfrastrukturPipeline:
    def __init__(self, db_engine):
        self.db_engine = db_engine
        self.validator = InfrastrukturValidator()
        self.transformer = InfrastrukturTransformer()
        
    def process(self, file_path: str, run_id: str, submitted_by: int):
        loader = GenericSubmissionLoader(
            db_engine=self.db_engine,
            validator=self.validator,
            transformer=self.transformer,
            dataset_name='INFRASTRUKTUR',
            batch_size=500
        )
        return loader.process_file(file_path, run_id, submitted_by)

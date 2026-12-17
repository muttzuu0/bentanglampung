from etl.core.generic_submission_loader import GenericSubmissionLoader
from etl.domains.apb_desa.validator import ApbDesaValidator
from etl.domains.apb_desa.transformer import ApbDesaTransformer

class ApbDesaPipeline:
    def __init__(self, db_engine):
        self.db_engine = db_engine
        self.validator = ApbDesaValidator()
        self.transformer = ApbDesaTransformer()
        
    def process(self, file_path: str, run_id: str, submitted_by: int):
        loader = GenericSubmissionLoader(
            db_engine=self.db_engine,
            validator=self.validator,
            transformer=self.transformer,
            dataset_name='APB_DESA',
            batch_size=500
        )
        return loader.process_file(file_path, run_id, submitted_by)

from etl.core.pipeline import ETLPipeline
from etl.core.extractor_factory import ExtractorFactory
from .validator import DemografiValidator
from .transformer import DemografiTransformer
from .loader import DemografiLoader
from .schema import get_schema
from pathlib import Path

def create_demografi_pipeline(db_service, source_path: Path) -> ETLPipeline:
    extractor = ExtractorFactory.get_extractor(source_path)
    schema = get_schema(source_path.name)
    validation_schema = {
        "expected_column_count": schema["EXPECTED_COLUMN_COUNT"],
        "columns": schema["EXPECTED_COLUMNS"]
    }
    
    return ETLPipeline(
        dataset_name=schema["DATASET_NAME"],
        extractor=extractor,
        validator=DemografiValidator(),
        transformer=DemografiTransformer(db_service, schema),
        loader=DemografiLoader(db_service, schema),
        schema=validation_schema
    )

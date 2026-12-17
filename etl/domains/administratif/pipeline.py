from etl.core.pipeline import ETLPipeline
from etl.core.extractor_factory import ExtractorFactory
from .validator import AdministratifValidator
from .transformer import AdministratifTransformer
from .loader import AdministratifLoader
from .schema import get_schema
from pathlib import Path

def create_administratif_pipeline(db_service, source_path: Path) -> ETLPipeline:
    extractor = ExtractorFactory.get_extractor(source_path)
    schema = get_schema(source_path.name)
    validation_schema = {
        "expected_column_count": schema["EXPECTED_COLUMN_COUNT"],
        "columns": schema["EXPECTED_COLUMNS"]
    }
    
    return ETLPipeline(
        dataset_name=schema["DATASET_NAME"],
        extractor=extractor,
        validator=AdministratifValidator(),
        transformer=AdministratifTransformer(db_service, schema),
        loader=AdministratifLoader(db_service, schema),
        schema=validation_schema
    )

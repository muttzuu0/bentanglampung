from etl.core.pipeline import ETLPipeline
from etl.core.extractor_factory import ExtractorFactory
from .validator import KesehatanValidator
from .transformer import KesehatanTransformer
from .loader import KesehatanLoader
from .schema import get_schema
from pathlib import Path

def create_kesehatan_pipeline(db_service, source_path: Path) -> ETLPipeline:
    extractor = ExtractorFactory.get_extractor(source_path)
    schema = get_schema(source_path.name)
    validation_schema = {
        "expected_column_count": schema["EXPECTED_COLUMN_COUNT"],
        "columns": schema["EXPECTED_COLUMNS"]
    }
    
    return ETLPipeline(
        dataset_name=schema["DATASET_NAME"],
        extractor=extractor,
        validator=KesehatanValidator(),
        transformer=KesehatanTransformer(db_service, schema),
        loader=KesehatanLoader(db_service, schema),
        schema=validation_schema
    )

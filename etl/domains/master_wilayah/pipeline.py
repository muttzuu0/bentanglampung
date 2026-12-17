from etl.core.pipeline import ETLPipeline
from etl.core.extractor_factory import ExtractorFactory
from .validator import WilayahValidator
from .transformer import WilayahTransformer
from .loader import WilayahLoader
from .schema import WILAYAH_SCHEMA
from pathlib import Path

def create_wilayah_pipeline(db_service, source_path: Path) -> ETLPipeline:
    # Extractor reads the Excel file
    extractor = ExtractorFactory.get_extractor(source_path)
    
    # We pass the expected schema formatted for BaseValidator
    validation_schema = {
        "expected_column_count": WILAYAH_SCHEMA["EXPECTED_COLUMN_COUNT"],
        "columns": WILAYAH_SCHEMA["EXPECTED_COLUMNS"]
    }
    
    return ETLPipeline(
        dataset_name=WILAYAH_SCHEMA["DATASET_NAME"],
        extractor=extractor,
        validator=WilayahValidator(),
        transformer=WilayahTransformer(db_service, WILAYAH_SCHEMA),
        loader=WilayahLoader(db_service, WILAYAH_SCHEMA),
        schema=validation_schema
    )

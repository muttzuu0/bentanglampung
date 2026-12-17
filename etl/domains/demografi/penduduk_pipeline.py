from pathlib import Path
from typing import Dict, Any

from etl.core.extractor_factory import ExtractorFactory
from etl.domains.demografi.penduduk_validator import PendudukValidator
from etl.domains.demografi.penduduk_transformer import PendudukTransformer
from etl.domains.demografi.penduduk_loader import PendudukLoader


class PendudukPipeline:
    """Orchestrator for the 'Penduduk dan KK' ETL process.
    
    Coordinates the execution flow from extraction to loading without 
    containing any business, transformation, or database logic itself.
    """

    def __init__(
        self,
        validator: PendudukValidator,
        transformer: PendudukTransformer,
        loader: PendudukLoader,
        schema: Dict[str, Any]
    ):
        """Initializes the pipeline with required components via Dependency Injection."""
        self.validator = validator
        self.transformer = transformer
        self.loader = loader
        self.schema = schema

    def run(self, source_path: Path) -> None:
        """Executes the end-to-end pipeline.
        
        Args:
            source_path (Path): Path to the source file (CSV/Excel).
            
        Raises:
            ExtractionError: If file reading fails.
            ValidationError: If data violates business rules.
            TransformError: If data casting/cleaning fails.
            LoadError: If database transaction fails.
        """
        # 1. Extract: Factory decides the engine based on file extension
        extractor = ExtractorFactory.get_extractor(source_path)
        raw_df = extractor.extract(source_path)

        # 2. Validate: Applies schema column names and checks rules
        validated_df = self.validator.validate(raw_df, self.schema)

        # 3. Transform: Cleans separators, casts types, and normalizes structure
        transformed_df = self.transformer.transform(validated_df)

        # 4. Load: Upserts strictly formatted data into PostgreSQL
        self.loader.load(transformed_df)

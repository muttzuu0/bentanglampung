import time
from pathlib import Path
from typing import Dict, Any

from etl.core.base_extractor import BaseExtractor
from etl.core.base_validator import BaseValidator
from etl.core.base_transformer import BaseTransformer
from etl.core.base_loader import BaseLoader
from etl.utils.logger import get_logger

class ETLPipeline:
    """
    Orchestrates the ETL process: Extract -> Validate -> Transform -> Load
    """

    def __init__(
        self,
        dataset_name: str,
        extractor: BaseExtractor,
        validator: BaseValidator,
        transformer: BaseTransformer,
        loader: BaseLoader,
        schema: Dict[str, Any]
    ):
        self.dataset_name = dataset_name
        self.extractor = extractor
        self.validator = validator
        self.transformer = transformer
        self.loader = loader
        self.schema = schema
        self.logger = get_logger(f"Pipeline-{self.dataset_name}")

    def run(self, source_path: Path) -> None:
        """
        Execute the full pipeline.
        """
        self.logger.info("=" * 50)
        self.logger.info(f"Starting ETL Pipeline for dataset: {self.dataset_name}")
        start_time = time.time()

        try:
            # 1. Extract
            self.logger.info("[1/4] Extracting data...")
            raw_df = self.extractor.extract(source_path)
            if raw_df is None or raw_df.empty:
                self.logger.warning("No records extracted. Aborting pipeline.")
                return

            # 2. Validate
            self.logger.info("[2/4] Validating data...")
            # validate() applies the schema and runs business rules
            validated_df = self.validator.validate(raw_df, self.schema)
            
            if validated_df.empty:
                self.logger.error("No valid records remain after validation. Aborting pipeline.")
                return

            # 3. Transform
            self.logger.info("[3/4] Transforming data...")
            transformed_df = self.transformer.transform(validated_df)
            
            if transformed_df.empty:
                self.logger.error("No valid records remain after transformation. Aborting pipeline.")
                return

            # 4. Load
            self.logger.info("[4/4] Loading data to database...")
            # Convert DataFrame to records as expected by BaseLoader
            import pandas as pd
            records = transformed_df.where(pd.notnull(transformed_df), None).to_dict(orient='records')
            self.loader.load(records)

            elapsed = time.time() - start_time
            self.logger.info("=" * 50)
            self.logger.info(f"ETL Pipeline '{self.dataset_name}' completed successfully in {elapsed:.2f} seconds.")
            self.logger.info(f"Summary: Loaded {len(records)} records")
            self.logger.info("=" * 50)

        except Exception as e:
            self.logger.error(f"ETL Pipeline '{self.dataset_name}' failed: {e}")
            raise

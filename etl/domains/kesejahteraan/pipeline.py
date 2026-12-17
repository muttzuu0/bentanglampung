from pathlib import Path
from typing import Dict, Any

from etl.core.extractor_factory import ExtractorFactory
from etl.domains.kesejahteraan.validator import KesejahteraanValidator
from etl.domains.kesejahteraan.transformer import KesejahteraanTransformer
from etl.core.generic_submission_loader import GenericSubmissionLoader


class KesejahteraanPipeline:
    """Orchestrator for the 'Kesejahteraan' ETL process."""

    def __init__(
        self,
        validator: KesejahteraanValidator,
        transformer: KesejahteraanTransformer,
        loader: GenericSubmissionLoader,
        schema: Dict[str, Any]
    ):
        self.validator = validator
        self.transformer = transformer
        self.loader = loader
        self.schema = schema

    def _mapper(self, row: Dict[str, Any]) -> Dict[str, Any]:
        """Maps a row to the KesejahteraanPublisher payload."""
        import uuid
        return {
            "tanggal_update": row.get("tanggal_update"),
            "pra_sejahtera": row.get("pra_sejahtera"),
            "sejahtera_1": row.get("sejahtera_1"),
            "sejahtera_2": row.get("sejahtera_2"),
            "sejahtera_3": row.get("sejahtera_3"),
            "sejahtera_3_plus": row.get("sejahtera_3_plus"),
            "jumlah_kk": row.get("jumlah_kk"),
            "staging_raw_id": str(uuid.uuid4()) # Mocked since we skip real staging
        }

    def run(self, source_path: Path) -> None:
        extractor = ExtractorFactory.get_extractor(source_path)
        raw_df = extractor.extract(source_path)

        validated_df = self.validator.validate(raw_df, self.schema)
        transformed_df = self.transformer.transform(validated_df)

        self.loader.load(
            df=transformed_df,
            dataset_identifier="KESEJAHTERAAN",
            source_filename=source_path.name,
            payload_mapper=self._mapper
        )

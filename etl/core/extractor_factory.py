from pathlib import Path

from etl.core.base_extractor import BaseExtractor
from etl.core.csv_extractor import CsvExtractor
from etl.core.excel_extractor import ExcelExtractor
from etl.core.exceptions import ExtractionError


class ExtractorFactory:
    """Factory class responsible for instantiating the appropriate data extractor.
    
    This factory determines the correct extractor implementation based on the
    file extension of the provided source path. It encapsulates the instantiation
    logic and ensures that the caller only needs to depend on the BaseExtractor
    abstraction.
    """
    
    @staticmethod
    def get_extractor(source: Path) -> BaseExtractor:
        """Determines and returns the appropriate extractor for the given file.
        
        Args:
            source (Path): The path to the source data file.
            
        Returns:
            BaseExtractor: An instantiated concrete extractor (CsvExtractor or ExcelExtractor).
            
        Raises:
            ExtractionError: If the file extension is not supported by any available extractor.
        """
        extension = source.suffix.lower()
        
        if extension == '.csv':
            return CsvExtractor()
        elif extension in ('.xls', '.xlsx'):
            return ExcelExtractor()
        else:
            raise ExtractionError(
                f"Unsupported file format: {extension}. "
                "ExtractorFactory only supports .csv, .xls, and .xlsx."
            )

import pandas as pd
from pathlib import Path

from etl.core.base_extractor import BaseExtractor
from etl.core.exceptions import ExtractionError


class ExcelExtractor(BaseExtractor):
    """Concrete implementation of BaseExtractor for Excel files (.xls, .xlsx).
    
    This extractor is responsible solely for reading an Excel file and converting
    it into a pandas DataFrame. It does not perform any data cleaning, transformation,
    or validation.
    """
    
    def extract(self, source: Path) -> pd.DataFrame:
        """Extracts data from the given Excel file into a pandas DataFrame.
        
        Args:
            source (Path): The absolute or relative path to the Excel data file.
            
        Returns:
            pd.DataFrame: A DataFrame containing the raw data extracted from the Excel file.
            
        Raises:
            FileNotFoundError: If the specified source file does not exist.
            ExtractionError: If the file cannot be read, parsed, or if the format is unsupported.
        """
        if not source.exists():
            raise FileNotFoundError(f"Source file not found: {source}")
            
        engine = self._get_engine(source)
        return self._read_excel(source, engine)
        
    def _get_engine(self, source: Path) -> str:
        """Determines the appropriate pandas engine based on the file extension.
        
        Args:
            source (Path): The path to the Excel file.
            
        Returns:
            str: The name of the engine to use ('xlrd' for .xls, 'openpyxl' for .xlsx).
            
        Raises:
            ExtractionError: If the file extension is not supported.
        """
        extension = source.suffix.lower()
        if extension == '.xls':
            return 'xlrd'
        elif extension == '.xlsx':
            return 'openpyxl'
        else:
            raise ExtractionError(f"Unsupported file extension: {extension}. Expected .xls or .xlsx.")
            
    def _read_excel(self, source: Path, engine: str) -> pd.DataFrame:
        """Reads the Excel file using pandas with the specified engine.
        
        Args:
            source (Path): The path to the Excel file.
            engine (str): The pandas engine to use for reading the file.
            
        Returns:
            pd.DataFrame: The extracted data.
            
        Raises:
            ExtractionError: If pandas fails to read the Excel file.
        """
        try:
            return pd.read_excel(
                source,
                engine=engine,
                sheet_name=0,
                header=0
            )
        except Exception as e:
            raise ExtractionError(f"Failed to extract data from {source}: {str(e)}") from e

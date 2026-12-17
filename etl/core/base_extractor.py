from abc import ABC, abstractmethod
from pathlib import Path

import pandas as pd


class BaseExtractor(ABC):
    """Abstract base class for all data extractors in the ETL pipeline.
    
    This class defines the fundamental contract for extracting raw data from
    a source file and loading it into a pandas DataFrame. Concrete implementations
    must provide the logic for reading specific file formats (e.g., CSV, Excel).
    """

    @abstractmethod
    def extract(self, source: Path) -> pd.DataFrame:
        """Extracts data from the given source file into a pandas DataFrame.

        Args:
            source (Path): The absolute or relative path to the source data file.

        Returns:
            pd.DataFrame: A DataFrame containing the raw data extracted from the source.
            
        Raises:
            NotImplementedError: If the method is not implemented by a subclass.
        """
        pass

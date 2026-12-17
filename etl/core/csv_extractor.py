import charset_normalizer
import pandas as pd
from pathlib import Path
from typing import Optional

from etl.core.base_extractor import BaseExtractor
from etl.core.exceptions import ExtractionError


class CsvExtractor(BaseExtractor):
    """Concrete implementation of BaseExtractor for CSV files.
    
    This class handles the extraction of data from CSV files into a pandas DataFrame.
    It implements a hybrid encoding detection strategy to robustly handle various
    file encodings commonly found in the source datasets.
    """

    ENCODING_SAMPLE_SIZE = 50000
    DEFAULT_DELIMITER = ";"
    FALLBACK_ENCODINGS = ["utf-8", "utf-8-sig", "latin1"]

    def extract(self, source: Path) -> pd.DataFrame:
        """Extracts data from a CSV file into a pandas DataFrame.

        Implements a fallback mechanism for file encoding, starting with an attempt
        to automatically detect the encoding, followed by standard fallbacks.

        Args:
            source (Path): The absolute or relative path to the CSV file.

        Returns:
            pd.DataFrame: A DataFrame containing the raw data extracted from the CSV.

        Raises:
            FileNotFoundError: If the source file does not exist.
            ExtractionError: If the file cannot be read with any of the attempted encodings.
            pandas.errors.ParserError: If the CSV file is malformed.
        """
        if not source.exists():
            raise FileNotFoundError(f"Source file not found: {source}")

        detected_encoding = self._detect_encoding(source)
        
        encodings_to_try = []
        if detected_encoding:
            encodings_to_try.append(detected_encoding)
            
        for fallback in self.FALLBACK_ENCODINGS:
            if fallback not in encodings_to_try:
                encodings_to_try.append(fallback)
                
        last_error: Optional[Exception] = None
        
        for encoding in encodings_to_try:
            try:
                return self._read_csv(source, encoding)
            except UnicodeDecodeError as e:
                last_error = e
            except LookupError as e:
                # Raised if the detected encoding name is unknown to Python
                last_error = e

        raise ExtractionError(
            f"Failed to read CSV {source} with attempted encodings "
            f"{encodings_to_try}. Last decoding error: {last_error}"
        )

    def _detect_encoding(self, source: Path) -> Optional[str]:
        """Detects the character encoding of the file.

        Reads a chunk of the file to guess the encoding using charset-normalizer API.

        Args:
            source (Path): The path to the CSV file.

        Returns:
            Optional[str]: The best guessed encoding string, or None if detection fails.
        """
        try:
            with source.open("rb") as f:
                raw_data = f.read(self.ENCODING_SAMPLE_SIZE)
                
            results = charset_normalizer.from_bytes(raw_data)
            best_match = results.best()
            
            if best_match:
                return best_match.encoding
            
            return None
        except OSError:
            # Relevantly catch file reading issues, ignoring other broad exceptions
            return None

    def _read_csv(self, source: Path, encoding: str) -> pd.DataFrame:
        """Reads the CSV file using pandas with specific constraints.

        Args:
            source (Path): The path to the CSV file.
            encoding (str): The encoding to use when reading the file.

        Returns:
            pd.DataFrame: The extracted DataFrame.
        """
        return pd.read_csv(
            source,
            sep=self.DEFAULT_DELIMITER,
            header=None,
            encoding=encoding
            # Rely on pandas default type inference; forcing dtype=str 
            # is a transformation step that belongs in the Transformer layer.
            # Allowing default engine to avoid artificial bottlenecks.
        )

from typing import Any, Dict, List, Optional
class ExtractionError(Exception):
    """Custom exception raised when data extraction fails.
    
    This exception should be raised by any concrete extractor (e.g., CsvExtractor,
    ExcelExtractor) when it is unable to successfully read or parse the source file.
    """
    pass



class TransformError(Exception):
    """Custom exception raised when data transformation fails."""
    pass

class LoadError(Exception):
    """Custom exception raised when data loading to database fails."""
    pass

class ValidationError(Exception):
    """Custom exception raised when data fails to pass business validation rules.
    
    This exception is specifically used by the Validation layer to signal that
    the extracted data does not meet the required schema, types, or domain constraints.
    """
    
    def __init__(self, message: str, details: Optional[List[Dict[str, Any]]] = None):
        """Initializes the ValidationError.
        
        Args:
            message (str): A general description of the validation failure.
            details (Optional[List[Dict[str, Any]]]): A list containing specific 
                details about the errors (e.g., row index, column name, exact constraint failed).
                Defaults to None.
        """
        super().__init__(message)
        self._message = message
        # Convert to tuple to guarantee immutability (read-only)
        self._details = tuple(details) if details is not None else tuple()

    @property
    def message(self) -> str:
        """str: The general validation error message."""
        return self._message
        
    @property
    def details(self) -> tuple:
        """tuple: The immutable detailed information about the validation errors."""
        return self._details

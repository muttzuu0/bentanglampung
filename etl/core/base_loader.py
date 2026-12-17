from abc import ABC, abstractmethod
from typing import List, Dict, Any

from etl.utils.logger import get_logger
from etl.core.db import DatabaseService

class BaseLoader(ABC):
    """
    Abstract Base Class for DB Loaders.
    Responsible for constructing and executing bulk UPSERT statements.
    """

    def __init__(self, db_service: DatabaseService):
        self.db_service = db_service
        self.logger = get_logger(self.__class__.__name__)

    @abstractmethod
    def load(self, records: List[Dict[str, Any]]) -> None:
        """
        Takes transformed records and loads them into PostgreSQL using execute_many.
        Must be implemented by subclasses.
        """
        pass

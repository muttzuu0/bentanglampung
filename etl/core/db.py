import os
from sqlalchemy.engine import Engine
from etl.config.database import get_engine

class DatabaseService:
    """Provides a singleton-like managed engine instance for ETL processes."""
    
    _instance = None
    
    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super(DatabaseService, cls).__new__(cls)
            cls._instance.engine = get_engine()
        return cls._instance

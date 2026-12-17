"""
Database configuration for the BENTANG ETL project.
Provides a reusable SQLAlchemy Engine and a connection tester.
"""

import logging
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError

from etl.config.settings import settings
from etl.utils.logger import get_logger

# Initialize logger for the database module
logger = get_logger(__name__)


def get_engine() -> Engine:
    """
    Create and return a SQLAlchemy Engine.
    
    The engine is configured with pool_pre_ping to automatically 
    test connections before using them from the pool.
    
    Returns:
        Engine: A SQLAlchemy engine instance.
    """
    return create_engine(
        settings.database_url,
        pool_pre_ping=True,
    )


def test_connection(engine: Engine) -> bool:
    """
    Test the database connection by executing a simple SELECT 1 query.
    
    Args:
        engine (Engine): The SQLAlchemy engine to test.
        
    Returns:
        bool: True if the connection is successful, False otherwise.
    """
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            # Fetch the result to ensure execution was fully successful
            result.scalar()
        
        logger.info("Database connection test successful (SELECT 1).")
        return True
        
    except SQLAlchemyError as e:
        logger.error(f"Database connection failed: {e}")
        return False
    except Exception as e:
        logger.error(f"An unexpected error occurred during database connection test: {e}")
        return False


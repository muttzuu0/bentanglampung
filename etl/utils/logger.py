"""
Logger utility module for BENTANG Lampung ETL pipeline.
Provides a standardized logging configuration that outputs to both
the console and a centralized log file.
"""

import logging
from pathlib import Path


def get_logger(name: str) -> logging.Logger:
    """
    Create and configure a standard logger instance.
    
    The logger outputs to both the console and 'logs/etl.log' with a specific format.
    It automatically handles creating the logs directory if it does not exist and
    prevents attaching duplicate handlers if called multiple times.
    
    Args:
        name (str): The name of the logger (typically __name__ of the calling module).
        
    Returns:
        logging.Logger: A configured logger instance.
    """
    logger = logging.getLogger(name)
    logger.setLevel(logging.INFO)

    # Prevent adding handlers multiple times if the logger already has them
    if not logger.handlers:
        # Define the strict format required
        # Format: [YYYY-MM-DD HH:MM:SS] [LEVEL] [MODULE] message
        log_format = "[%(asctime)s] [%(levelname)s] [%(name)s] %(message)s"
        date_format = "%Y-%m-%d %H:%M:%S"
        formatter = logging.Formatter(fmt=log_format, datefmt=date_format)

        # 1. Console Handler
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.INFO)
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)

        # 2. File Handler
        # Base directory of the project (assuming this file is in etl/utils/logger.py)
        base_dir = Path(__file__).resolve().parent.parent
        logs_dir = base_dir / "logs"
        
        # Create logs directory if it doesn't exist
        logs_dir.mkdir(parents=True, exist_ok=True)
        
        log_file_path = logs_dir / "etl.log"
        file_handler = logging.FileHandler(log_file_path, encoding="utf-8")
        file_handler.setLevel(logging.INFO)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

    return logger

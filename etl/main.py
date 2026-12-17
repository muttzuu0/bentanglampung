"""
Entry point for the BENTANG Lampung ETL pipeline.
Parses command-line arguments and dispatches the appropriate dataset loader.
"""

import argparse
import sys

from utils.logger import get_logger

logger = get_logger("main")

# Registry of supported dataset names
SUPPORTED_DATASETS: list[str] = ["penduduk"]


def run_dataset(dataset: str) -> None:
    """
    Run the ETL pipeline for a specific dataset.

    Args:
        dataset (str): The name of the dataset to process.
    """
    if dataset == "penduduk":
        logger.info("Penduduk ETL is not implemented yet.")
    else:
        logger.warning(f"Unknown dataset: '{dataset}'. Skipping.")


def main() -> None:
    """
    Parse CLI arguments and orchestrate the ETL execution.
    """
    parser = argparse.ArgumentParser(
        description="BENTANG Lampung ETL Pipeline",
    )
    parser.add_argument(
        "--dataset",
        type=str,
        choices=["penduduk", "all"],
        default="all",
        help="Dataset to process. Use 'all' to run every registered pipeline. Default: all",
    )

    args = parser.parse_args()

    logger.info("=" * 60)
    logger.info("BENTANG Lampung ETL Pipeline started.")
    logger.info(f"Selected dataset: {args.dataset}")
    logger.info("=" * 60)

    try:
        if args.dataset == "all":
            if not SUPPORTED_DATASETS:
                logger.info("No ETL pipeline has been registered yet.")
            else:
                for ds in SUPPORTED_DATASETS:
                    run_dataset(ds)
        else:
            run_dataset(args.dataset)

        logger.info("ETL Pipeline finished successfully.")

    except Exception as e:
        logger.error(f"ETL Pipeline failed: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()

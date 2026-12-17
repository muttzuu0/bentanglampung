import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    """
    Application Settings class using pydantic-settings.
    Provides robust typing and automatic .env loading.
    """

    # Database configurations (wajib diisi melalui etl/.env atau OS environment)
    DB_HOST: str = ""
    DB_PORT: str = ""
    DB_NAME: str = ""
    DB_USER: str = ""
    DB_PASSWORD: str = ""

    # Paths (Dynamically constructed)
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    RAW_DATA_DIR: str = os.path.join(BASE_DIR, "raw")
    LOGS_DIR: str = os.path.join(BASE_DIR, "logs")

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"),
        env_file_encoding='utf-8',
        extra='ignore',
    )

    def validate_database_config(self) -> None:
        """
        Memastikan seluruh variabel konfigurasi database tersedia sebelum membuat koneksi.
        """
        required_keys = ("DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD")
        missing = [key for key in required_keys if not str(getattr(self, key, "")).strip()]
        if missing:
            raise RuntimeError(
                "Konfigurasi database ETL belum lengkap. Environment variable berikut wajib diisi "
                f"pada etl/.env atau OS environment: {', '.join(missing)}. "
                "Lihat etl/.env.example sebagai referensi."
            )

        try:
            int(self.DB_PORT)
        except ValueError as exc:
            raise RuntimeError(
                "Environment variable DB_PORT pada konfigurasi ETL harus berupa angka port yang valid."
            ) from exc

    @property
    def database_url(self) -> str:
        """
        Constructs and returns the database connection URL for SQLAlchemy.

        Returns:
            str: PostgreSQL connection URL.
        """
        self.validate_database_config()
        url = URL.create(
            drivername="postgresql+psycopg2",
            username=self.DB_USER,
            password=self.DB_PASSWORD,
            host=self.DB_HOST,
            port=int(self.DB_PORT),
            database=self.DB_NAME,
        )
        return url.render_as_string(hide_password=False)


# Instantiate a global settings object to be imported across the project
settings = Settings()

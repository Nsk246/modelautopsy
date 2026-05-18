from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    environment: str = "development"
    max_file_size_mb: int = 50

    class Config:
        env_file = "backend/.env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()

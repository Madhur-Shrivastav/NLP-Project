from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    gemini_api_key: str
    gemini_model: str = "gemini-2.5-flash"

    supabase_url: str
    supabase_service_role_key: str
    supabase_storage_bucket: str = "documents"

    embedding_model: str = "thenlper/gte-small"
    embedding_dimension: int = 384

    chunk_size: int = 900
    chunk_overlap: int = 150
    retrieval_top_k: int = 5
    max_upload_size_mb: int = 20

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

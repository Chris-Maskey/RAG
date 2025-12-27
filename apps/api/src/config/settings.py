from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Gemini API
    gemini_api_key: str

    # Qdrant Vector DB
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "docs"

    # Embedding Configuration
    embed_model: str = "gemini-embedding-001"
    embed_dim: int = 3072

    # Chunking Configuration
    chunk_size: int = 1000
    chunk_overlap: int = 200

    # LLM Configuration
    llm_model: str = "gemini-2.5-flash"
    llm_temperature: float = 0.2
    llm_max_tokens: int = 1024

    # Inngest Configuration
    inngest_event_key: str = ""
    inngest_signing_key: str = ""
    inngest_app_id: str = "RAG Application"
    inngest_is_production: bool = False


# Global settings instance
settings = Settings()

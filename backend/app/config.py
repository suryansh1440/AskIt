from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    All configuration comes from environment variables.
    Never hardcode passwords or URLs in source code.
    Swapping Postgres → MySQL later only requires changing .env, not code.
    """

    # App
    APP_NAME: str = "AskIt"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://askit:askit_secret@localhost:5432/askit_db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379"

    # MinIO / S3
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "askit_minio"
    MINIO_SECRET_KEY: str = "askit_minio_secret"
    MINIO_BUCKET: str = "askit-files"
    MINIO_SECURE: bool = False

    # Auth
    JWT_SECRET: str = "change-this-in-production"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # AI / LLM
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    EMBEDDING_MODEL: str = "text-embedding-3-small"

    class Config:
        env_file = ".env"
        extra = "allow"


# Single shared instance — import this everywhere instead of re-reading env vars
settings = Settings()

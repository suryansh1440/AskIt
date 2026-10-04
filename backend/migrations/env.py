from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context

# Import our app config and all models so Alembic can detect schema changes
from app.config import settings
from app.core.database import Base

# Import ALL models here so their tables are included in autogenerate.
from app.models.user import User  # noqa: F401
from app.models.dataset import Dataset  # noqa: F401
from app.models.dataset_profile import DatasetProfile  # noqa: F401
from app.models.semantic_layer import DatasetSemanticLayer  # noqa: F401
from app.models.schema_embedding import SchemaEmbedding  # noqa: F401
from app.models.conversation import Conversation, Message  # noqa: F401

# Alembic Config object
config = context.config

# Override sqlalchemy.url with our env-var-based connection string.
# Alembic uses the sync psycopg v3 driver — our app uses asyncpg (async).
# Both point to the same Postgres database, just different drivers.
sync_db_url = settings.DATABASE_URL.replace(
    "postgresql+asyncpg", "postgresql+psycopg"
)
config.set_main_option("sqlalchemy.url", sync_db_url)

# Set up logging from alembic.ini
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# This is what Alembic inspects to detect table/column changes
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Generate SQL script without connecting to DB."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations against a live Postgres connection."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

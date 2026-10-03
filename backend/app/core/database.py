from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

# Create async engine — one shared engine for the whole app
# echo=True logs every SQL statement in debug mode (useful during development)
engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG)

# Session factory — creates a new session per request
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    """
    Base class for all database models.
    Every model (User, Dataset, Conversation, etc.) inherits from this.
    SQLAlchemy uses this to track all tables automatically for migrations.
    """
    pass


async def get_db():
    """
    FastAPI dependency — injects a database session into route handlers.
    Usage: db: AsyncSession = Depends(get_db)
    Session is automatically closed after the request finishes (context manager).
    """
    async with AsyncSessionLocal() as session:
        yield session

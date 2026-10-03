from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User


class UserRepository:
    """
    Handles all database operations for the User model.

    Single Responsibility: ONLY raw DB reads/writes.
    No business logic, no password hashing — that belongs in the service layer.

    Injecting AsyncSession makes this easy to test with a mock session.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(
        self,
        email: str,
        hashed_password: str,
        full_name: str | None,
    ) -> User:
        """Insert a new user row and return the created User object."""
        user = User(email=email, hashed_password=hashed_password, full_name=full_name)
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def get_by_email(self, email: str) -> User | None:
        """Return the user with this email, or None if not found."""
        result = await self.db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: str) -> User | None:
        """Return the user with this UUID, or None if not found."""
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

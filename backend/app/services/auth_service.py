from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.user_repo import UserRepository
from app.core.security import hash_password, verify_password, create_access_token, decode_token
from app.models.user import User


class AuthService:
    """
    Business logic for authentication.

    Single Responsibility: validates inputs, hashes passwords, creates tokens.
    Does NOT know about HTTP (no Request/Response objects here).
    Does NOT know about the database schema (delegates to UserRepository).

    This layer is where all auth rules live:
    - "Email must be unique"
    - "Wrong password → error"
    - "Token must be valid to access protected routes"
    """

    def __init__(self, db: AsyncSession):
        self.repo = UserRepository(db)

    async def register(
        self,
        email: str,
        password: str,
        full_name: str | None,
    ) -> tuple[User, str]:
        """
        Create a new user account.
        Returns (user, jwt_token).
        Raises ValueError if the email is already registered.
        """
        existing = await self.repo.get_by_email(email)
        if existing:
            raise ValueError("Email already registered")

        hashed = hash_password(password)
        user = await self.repo.create(email, hashed, full_name)
        token = create_access_token(user.id)
        return user, token

    async def login(self, email: str, password: str) -> tuple[User, str]:
        """
        Verify credentials and return a JWT token.
        Raises ValueError if email not found or password is wrong.
        Note: we give the same error for both cases to prevent email enumeration.
        """
        user = await self.repo.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            raise ValueError("Invalid email or password")

        token = create_access_token(user.id)
        return user, token

    async def get_current_user(self, token: str) -> User:
        """
        Decode a JWT and return the corresponding User.
        Raises ValueError if token is invalid, expired, or user not found.
        Used by the get_current_user_dep dependency in protected routes.
        """
        user_id = decode_token(token)  # raises ValueError on bad token
        user = await self.repo.get_by_id(user_id)
        if not user:
            raise ValueError("User not found")
        return user

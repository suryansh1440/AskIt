from pydantic import BaseModel, EmailStr


class RegisterRequest(BaseModel):
    """What the client sends when creating a new account."""
    email: EmailStr
    password: str
    full_name: str | None = None


class LoginRequest(BaseModel):
    """What the client sends when logging in."""
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Returned after successful register or login."""
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """
    Public user profile returned from /auth/me.
    IMPORTANT: hashed_password is intentionally excluded here.
    """
    id: str
    email: str
    full_name: str | None
    is_active: bool

    class Config:
        from_attributes = True  # allows building from SQLAlchemy model instances


class MessageResponse(BaseModel):
    """Standard message response."""
    message: str


class ErrorResponse(BaseModel):
    """Standard error response."""
    detail: str

import logging
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.database import get_db
from app.services.auth_service import AuthService
from app.schemas.auth import RegisterRequest, LoginRequest, UserResponse

logger = logging.getLogger("askit.auth")
router = APIRouter(prefix="/auth", tags=["Auth"])


def set_auth_cookie(response: Response, token: str) -> None:
    """Set the JWT inside an HttpOnly cookie."""
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        max_age=settings.JWT_EXPIRE_MINUTES * 60,
        expires=settings.JWT_EXPIRE_MINUTES * 60,
        samesite="lax",
        secure=False,  # Set to True in production with HTTPS
        path="/",
    )


def clear_auth_cookie(response: Response) -> None:
    """Clear the auth cookie on logout."""
    response.delete_cookie(
        key="access_token",
        path="/",
        samesite="lax",
        httponly=True,
    )


async def get_current_user_dep(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Reusable FastAPI dependency — extracts JWT from HttpOnly cookie first,
    or falls back to 'Authorization: Bearer <token>' header.
    Add `user=Depends(get_current_user_dep)` to any route that requires login.
    """
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        service = AuthService(db)
        return await service.get_current_user(token)
    except ValueError as e:
        logger.warning(f"Authentication failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(
    body: RegisterRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new user account.
    Sets HttpOnly cookie containing JWT and returns the User profile.
    """
    try:
        service = AuthService(db)
        user, token = await service.register(body.email, body.password, body.full_name)
        set_auth_cookie(response, token)
        logger.info(f"User registered: {user.email}")
        return user
    except ValueError as e:
        logger.warning(f"Registration failed for {body.email}: {e}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=UserResponse)
async def login(
    body: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """
    Login with email + password.
    Sets HttpOnly cookie containing JWT and returns the User profile.
    """
    try:
        service = AuthService(db)
        user, token = await service.login(body.email, body.password)
        set_auth_cookie(response, token)
        logger.info(f"User logged in: {user.email}")
        return user
    except ValueError as e:
        logger.warning(f"Login failed for {body.email}: {e}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/logout")
async def logout(response: Response):
    """Clear authentication cookie."""
    clear_auth_cookie(response)
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def me(user=Depends(get_current_user_dep)):
    """Return current user's profile. Validates HttpOnly cookie or Bearer token."""
    return user


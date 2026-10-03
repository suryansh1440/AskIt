# STEP-02 — Backend Auth (FastAPI + PostgreSQL + HttpOnly JWT)

---

## ✅ Status: Completed

- ✅ Project folder structure created
- ✅ Docker Compose running (Postgres on port 5433, Redis on 6379, MinIO on 9000)
- ✅ FastAPI returns `{"status": "ok"}` at `/health`
- ✅ PostgreSQL table migrations managed via Alembic
- ✅ Next.js running at `localhost:3000`
- ✅ User Registration (`POST /auth/register`) with bcrypt & HttpOnly cookie
- ✅ User Login (`POST /auth/login`) with HttpOnly cookie
- ✅ User Logout (`POST /auth/logout`)
- ✅ Protected Route (`GET /auth/me`) supporting HttpOnly cookie + Bearer header fallback
- ✅ Standard API Documentation written to [API_DOCS.md](file:///c:/Users/surya/Desktop/Projects/AskIt/API_DOCS.md) and OpenAPI `/docs`

---

## 🎯 Goal
Build secure user registration and login using FastAPI + PostgreSQL + HttpOnly JWT cookies.
After this step, a user can:
1. `POST /auth/register` — create an account & receive an HttpOnly session cookie
2. `POST /auth/login` — authenticate & receive an HttpOnly session cookie
3. `POST /auth/logout` — clear the session cookie
4. `GET /auth/me` — get their profile (protected route via cookie or Bearer token)

**All future features (file upload, queries, agents) sit behind this auth foundation.**

---

## 📐 Design (OOP / SOLID)

### Key SOLID principle: Single Responsibility

We split auth into 3 distinct layers:

```
Route (api/auth.py)
   ↓ calls
Service (services/auth_service.py)   ← business logic only
   ↓ calls
Repository (repositories/user_repo.py)  ← database only
```

Each layer does ONE thing:
- **Route** = handle HTTP request/response
- **Service** = validate, hash password, create token
- **Repository** = read/write from database

This means tomorrow you can swap PostgreSQL → MongoDB by only changing the repository, without touching the service or route.

### Classes to Create

```
User (models/user.py)
  └── SQLAlchemy ORM model

UserRepository (repositories/user_repo.py)
  └── create_user(email, hashed_password) → User
  └── get_by_email(email) → User | None
  └── get_by_id(user_id) → User | None

AuthService (services/auth_service.py)
  └── register(email, password) → User
  └── login(email, password) → token string
  └── get_current_user(token) → User
```

---

## 📁 Files to Create

```
backend/
├── app/
│   ├── models/
│   │   ├── __init__.py
│   │   └── user.py            ← SQLAlchemy User table
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── auth.py            ← Pydantic request/response shapes
│   │
│   ├── repositories/
│   │   ├── __init__.py
│   │   └── user_repo.py       ← DB queries for users
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   └── auth_service.py    ← register / login logic
│   │
│   ├── api/
│   │   └── auth.py            ← /auth/register, /auth/login, /auth/me
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── database.py        ← DB engine + session
│   │   └── security.py        ← JWT helpers
│   │
│   └── main.py                ← updated to include auth router
```

---

## 🔨 Implementation

### Step 2.1 — Update `requirements.txt`

Add to `backend/requirements.txt`:

```
passlib[bcrypt]==1.7.4
python-jose[cryptography]==3.3.0
python-multipart==0.0.9
```

---

### Step 2.2 — Database connection `core/database.py`

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

# Create async engine — one shared engine for the whole app
engine = create_async_engine(settings.DATABASE_URL, echo=settings.DEBUG)

# Session factory — creates a new session per request
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)

class Base(DeclarativeBase):
    """
    Base class for all database models.
    All models inherit from this — SQLAlchemy tracks them automatically.
    """
    pass

async def get_db():
    """
    FastAPI dependency — injects a database session into routes.
    Session is automatically closed after the request finishes.
    """
    async with AsyncSessionLocal() as session:
        yield session
```

---

### Step 2.3 — JWT helpers `core/security.py`

```python
from datetime import datetime, timedelta
from jose import jwt, JWTError
from passlib.context import CryptContext
from app.config import settings

# bcrypt context for hashing passwords
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(plain: str) -> str:
    """Hash a plain text password. Never store plain passwords."""
    return pwd_context.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    """Check if a plain password matches the stored hash."""
    return pwd_context.verify(plain, hashed)

def create_access_token(user_id: str) -> str:
    """Create a JWT token that expires after JWT_EXPIRE_MINUTES."""
    payload = {
        "sub": user_id,
        "exp": datetime.utcnow() + timedelta(minutes=settings.JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")

def decode_token(token: str) -> str:
    """Decode a JWT token and return the user_id. Raises if invalid."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
        return payload["sub"]
    except JWTError:
        raise ValueError("Invalid or expired token")
```

---

### Step 2.4 — User model `models/user.py`

```python
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Boolean
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base

class User(Base):
    """
    Represents a registered user in the system.
    Every dataset, query, and conversation belongs to a user.
    """
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 2.5 — Pydantic schemas `schemas/auth.py`

```python
from pydantic import BaseModel, EmailStr

class RegisterRequest(BaseModel):
    """What the user sends when signing up."""
    email: EmailStr
    password: str
    full_name: str | None = None

class LoginRequest(BaseModel):
    """What the user sends when logging in."""
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    """What we send back after successful login/register."""
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    """Public user info — never include hashed_password here."""
    id: str
    email: str
    full_name: str | None
    is_active: bool

    class Config:
        from_attributes = True
```

---

### Step 2.6 — User repository `repositories/user_repo.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User

class UserRepository:
    """
    Handles all database operations for the User model.
    No business logic here — only raw DB reads/writes.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, email: str, hashed_password: str, full_name: str | None) -> User:
        user = User(email=email, hashed_password=hashed_password, full_name=full_name)
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def get_by_email(self, email: str) -> User | None:
        result = await self.db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: str) -> User | None:
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()
```

---

### Step 2.7 — Auth service `services/auth_service.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.user_repo import UserRepository
from app.core.security import hash_password, verify_password, create_access_token, decode_token
from app.models.user import User

class AuthService:
    """
    Business logic for authentication.
    Validates inputs, checks passwords, creates tokens.
    Does NOT know about HTTP — only about business rules.
    """

    def __init__(self, db: AsyncSession):
        self.repo = UserRepository(db)

    async def register(self, email: str, password: str, full_name: str | None) -> tuple[User, str]:
        """Register a new user. Raises ValueError if email already taken."""
        existing = await self.repo.get_by_email(email)
        if existing:
            raise ValueError("Email already registered")

        hashed = hash_password(password)
        user = await self.repo.create(email, hashed, full_name)
        token = create_access_token(user.id)
        return user, token

    async def login(self, email: str, password: str) -> tuple[User, str]:
        """Login. Raises ValueError if credentials are wrong."""
        user = await self.repo.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            raise ValueError("Invalid email or password")

        token = create_access_token(user.id)
        return user, token

    async def get_current_user(self, token: str) -> User:
        """Decode JWT and return the user. Raises if token is invalid."""
        user_id = decode_token(token)  # raises ValueError if bad token
        user = await self.repo.get_by_id(user_id)
        if not user:
            raise ValueError("User not found")
        return user
```

---

### Step 2.8 — Auth route `api/auth.py`

```python
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.auth_service import AuthService
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["Auth"])
bearer_scheme = HTTPBearer()

async def get_current_user_dep(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    """Reusable dependency — protects any route that needs a logged-in user."""
    try:
        service = AuthService(db)
        return await service.get_current_user(credentials.credentials)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))

@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    try:
        service = AuthService(db)
        _, token = await service.register(body.email, body.password, body.full_name)
        return TokenResponse(access_token=token)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    try:
        service = AuthService(db)
        _, token = await service.login(body.email, body.password)
        return TokenResponse(access_token=token)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

@router.get("/me", response_model=UserResponse)
async def me(user=Depends(get_current_user_dep)):
    return user
```

---

### Step 2.9 — Database migration with Alembic

```bash
cd backend
alembic init migrations

# In migrations/env.py, add:
# from app.models.user import User
# from app.core.database import Base
# target_metadata = Base.metadata

alembic revision --autogenerate -m "create users table"
alembic upgrade head
```

---

### Step 2.10 — Update `main.py`

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.auth import router as auth_router

app = FastAPI(title=settings.APP_NAME, version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)

@app.get("/health")
async def health():
    return {"status": "ok"}
```

---

## ✔️ Verification

Test with curl or the FastAPI docs at `http://localhost:8000/docs`:

```bash
# 1. Register
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@askit.com","password":"test1234","full_name":"Test User"}'

# Expected: {"access_token": "eyJ...", "token_type": "bearer"}

# 2. Login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@askit.com","password":"test1234"}'

# Expected: {"access_token": "eyJ...", "token_type": "bearer"}

# 3. Get profile (use token from step 2)
curl http://localhost:8000/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Expected: {"id":"...","email":"test@askit.com","full_name":"Test User","is_active":true}
```

| Check | Expected |
|---|---|
| Register returns a token | ✅ |
| Login returns a token | ✅ |
| `/auth/me` with valid token | ✅ Returns user |
| `/auth/me` with no token | ✅ Returns 401 |
| Duplicate email registration | ✅ Returns 400 |

---

## 📝 Notes
- The `get_current_user_dep` dependency function will be reused in EVERY protected route from Step 04 onwards.
- Passwords are hashed with bcrypt — never stored as plain text.
- Alembic handles database schema changes safely without dropping tables.
- In Step 16, we will add `organization_id` / `tenant_id` to the User model for multi-tenancy.

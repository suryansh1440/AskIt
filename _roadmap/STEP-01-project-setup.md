# STEP-01 — Project Structure + Docker + Environment

---

## ✅ Previous Progress
- Nothing yet. This is the very first step.

---

## 🎯 Goal
Set up the complete folder structure for both frontend (Next.js) and backend (FastAPI).
Add Docker Compose so all services (Postgres, Redis, MinIO) start with one command.
Set up `.env` files so configuration is never hardcoded.

**By the end of this step you will have:**
- A running `docker-compose up` that starts Postgres + Redis + MinIO
- A FastAPI server that returns `{"status": "ok"}` at `/health`
- A Next.js app that shows a blank page at `localhost:3000`

---

## 📐 Design (OOP / SOLID)

No classes yet — this step is purely infrastructure.

The key principle here is **Dependency Inversion (D)**:
> All services read config from environment variables, never from hardcoded values.
> This means swapping Postgres → MySQL later only requires changing `.env`, not code.

```
Config (env vars)
    ↓
Application
    ↑
Never hardcode connection strings in source code
```

---

## 📁 Folder Structure to Create

```
AskIt/
│
├── _roadmap/               ← (this folder, already exists)
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py         ← FastAPI entry point
│   │   ├── config.py       ← reads all env vars
│   │   └── api/
│   │       └── __init__.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── (Next.js app — created by npx)
│   └── .env.example
│
└── docker-compose.yml      ← starts Postgres + Redis + MinIO
```

---

## 🔨 Implementation

### Step 1.1 — `docker-compose.yml`

Create `AskIt/docker-compose.yml`:

```yaml
version: "3.9"

services:
  postgres:
    image: pgvector/pgvector:pg16      # Postgres with pgvector built-in
    container_name: askit_postgres
    environment:
      POSTGRES_USER: askit
      POSTGRES_PASSWORD: askit_secret
      POSTGRES_DB: askit_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: askit_redis
    ports:
      - "6379:6379"

  minio:
    image: minio/minio
    container_name: askit_minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: askit_minio
      MINIO_ROOT_PASSWORD: askit_minio_secret
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data

volumes:
  postgres_data:
  minio_data:
```

---

### Step 1.2 — Backend `requirements.txt`

Create `AskIt/backend/requirements.txt`:

```
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.8.2
pydantic-settings==2.4.0
sqlalchemy==2.0.35
asyncpg==0.29.0
alembic==1.13.2
python-dotenv==1.0.1
psycopg2-binary==2.9.9
```

> **Why these?**
> - `fastapi` + `uvicorn` = web server
> - `pydantic-settings` = reads `.env` into typed Python classes (no hardcoding)
> - `sqlalchemy` + `asyncpg` = async database access
> - `alembic` = database migrations (safe schema changes)

---

### Step 1.3 — Backend `config.py`

Create `AskIt/backend/app/config.py`:

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """
    All configuration comes from environment variables.
    Never hardcode passwords or URLs in source code.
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

    class Config:
        env_file = ".env"

# Single shared instance used everywhere
settings = Settings()
```

---

### Step 1.4 — Backend `main.py`

Create `AskIt/backend/app/main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    description="AI Data Intelligence Platform",
    version="0.1.0",
)

# Allow Next.js frontend to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    """Simple health check — confirms the server is running."""
    return {"status": "ok", "app": settings.APP_NAME}
```

---

### Step 1.5 — Backend `.env.example`

Create `AskIt/backend/.env.example`:

```env
# Copy this to .env and fill in real values
APP_NAME=AskIt
DEBUG=true
DATABASE_URL=postgresql+asyncpg://askit:askit_secret@localhost:5432/askit_db
REDIS_URL=redis://localhost:6379
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=askit_minio
MINIO_SECRET_KEY=askit_minio_secret
MINIO_BUCKET=askit-files
MINIO_SECURE=false
JWT_SECRET=change-this-in-production
JWT_EXPIRE_MINUTES=10080
```

---

### Step 1.6 — Backend `Dockerfile`

Create `AskIt/backend/Dockerfile`:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

---

### Step 1.7 — Create Next.js Frontend

Run this command inside `AskIt/`:

```bash
cd frontend
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-git
```

Then create `AskIt/frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

---

### Step 1.8 — Backend `__init__.py` files

Create these empty files:
- `AskIt/backend/app/__init__.py`
- `AskIt/backend/app/api/__init__.py`

---

## ▶️ How to Run This Step

```bash
# 1. Start infrastructure
docker-compose up -d

# 2. Start backend
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 3. Start frontend (separate terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## ✔️ Verification

| Check | Expected Result |
|---|---|
| `curl http://localhost:8000/health` | `{"status":"ok","app":"AskIt"}` |
| `http://localhost:3000` | Next.js default page loads |
| `http://localhost:9001` | MinIO console login page |
| Docker Desktop | 3 containers running (postgres, redis, minio) |

If all 4 checks pass, **Step 1 is complete**. Move to STEP-02.

---

## 📝 Notes
- Never commit your `.env` file. Add it to `.gitignore`.
- The `pgvector/pgvector:pg16` image is important — it includes the vector extension we need later for semantic search (Step 08).
- MinIO is S3-compatible — when you move to production, you can swap it for AWS S3 by just changing env vars.

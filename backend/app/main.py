import logging
from contextlib import asynccontextmanager
import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.config import settings
from app.api.auth import router as auth_router
from app.api.datasets import router as datasets_router
from app.api.conversations import router as conversations_router
from app.api.sources import router as sources_router
from app.api.admin import router as admin_router
from app.core.socket_manager import mount_socketio

# Silence noisy third-party loggers
logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
logging.getLogger("sqlalchemy.pool").setLevel(logging.WARNING)
logging.getLogger("uvicorn.error").setLevel(logging.INFO)

logger = logging.getLogger("askit")

tags_metadata = [
    {
        "name": "Authentication",
        "description": "User registration, authentication with secure HttpOnly cookies, and profile management.",
    },
    {
        "name": "Datasets",
        "description": "Upload, list, inspect, and delete spreadsheet (.xlsx, .xls) and CSV datasets.",
    },
    {
        "name": "System",
        "description": "Health checks, system diagnostics, and server availability.",
    },
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Graceful lifespan startup and shutdown handler."""
    logger.info("Starting AskIt backend...")
    if settings.LANGCHAIN_TRACING_V2:
        logger.info(f"LangSmith Tracing: ENABLED (Project: '{settings.LANGCHAIN_PROJECT}')")
    else:
        logger.info("LangSmith Tracing: DISABLED")
    try:
        yield
    except (asyncio.CancelledError, KeyboardInterrupt):
        pass
    finally:
        logger.info("AskIt backend shutdown complete.")


app = FastAPI(
    title=f"{settings.APP_NAME} API",
    description=(
        "### AskIt — AI Data Analytics Platform API\n\n"
        "Connect Excel, CSV, and SQL databases, query in natural language, "
        "and generate rich interactive charts and automated insights."
    ),
    version="0.1.0",
    openapi_tags=tags_metadata,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS configuration for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(datasets_router)
app.include_router(conversations_router)
app.include_router(sources_router)
app.include_router(admin_router)

# Mount Socket.IO
mount_socketio(app)


class HealthResponse(BaseModel):
    status: str = Field(..., description="Server status indicator", examples=["ok"])
    app: str = Field(..., description="Application name", examples=["AskIt"])


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["System"],
    summary="Service health check",
    description="Returns the operational status of the AskIt API service.",
)
async def health_check():
    """Simple health check — confirms the server is healthy and responding."""
    return HealthResponse(status="ok", app=settings.APP_NAME)
# Server reloaded with live database chat support




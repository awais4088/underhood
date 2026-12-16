from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.ai.client import AIError, AINotConfiguredError, AIRateLimitedError
from app.api.router import api_router
from app.content.registry import get_registry
from app.core.config import get_settings
from app.core.db import init_db
from app.core.errors import AppError


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_registry()  # load and validate all language content at startup; fail fast if invalid
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(AppError)
    async def app_error(_: Request, exc: AppError):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    @app.exception_handler(AINotConfiguredError)
    async def ai_not_configured(_: Request, exc: AINotConfiguredError):
        return JSONResponse(status_code=503, content={"detail": str(exc), "code": "ai_not_configured"})

    @app.exception_handler(AIRateLimitedError)
    async def ai_rate_limited(_: Request, exc: AIRateLimitedError):
        return JSONResponse(status_code=502, content={"detail": str(exc), "code": "ai_rate_limited"})

    @app.exception_handler(AIError)
    async def ai_error(_: Request, exc: AIError):
        return JSONResponse(status_code=502, content={"detail": str(exc), "code": "ai_error"})

    app.include_router(api_router, prefix=settings.api_prefix)
    return app


app = create_app()

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.error_handlers import add_error_handlers
from app.api.router import api_router
from app.content.registry import get_registry
from app.core.config import get_settings
from app.core.db import engine
from app.core.migrations import migrate
from app.core.rate_limit import SlidingWindowLimiter


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_registry()  # load and validate all language content at startup; fail fast if invalid
    migrate(engine)  # every schema change is a migration (app/core/migrations.py)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, lifespan=lifespan)
    app.state.auth_limiter = SlidingWindowLimiter(
        settings.auth_rate_limit_attempts, settings.auth_rate_limit_window_seconds
    )
    app.state.onboarding_limiter = SlidingWindowLimiter(
        settings.onboarding_rate_limit_attempts, settings.onboarding_rate_limit_window_seconds
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    add_error_handlers(app)
    app.include_router(api_router, prefix=settings.api_prefix)
    return app


app = create_app()

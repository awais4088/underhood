from fastapi import APIRouter

from app.api.routes import assessments, challenges, interviews, languages, mentor
from app.core.deps import AppSettings
from app.schemas.api import HealthOut

api_router = APIRouter()
api_router.include_router(languages.router)
api_router.include_router(assessments.router)
api_router.include_router(challenges.router)
api_router.include_router(interviews.router)
api_router.include_router(mentor.router)


@api_router.get("/health", tags=["health"], response_model=HealthOut)
def health(settings: AppSettings) -> HealthOut:
    """Liveness, plus whether an AI provider is configured (the frontend warns up front if not)."""
    return HealthOut(status="ok", ai_configured=bool(settings.llm_api_key), ai_model=settings.llm_model)

"""Mounts every route module under /api.

Only the routes on `api_router` itself are public: health, the catalog and the sign-in routes (whose
`/me` routes require a token through their own dependencies). Everything mounted on `protected` requires
a valid access token (tests/test_auth.py walks every route to check it).
"""

from fastapi import APIRouter, Depends

from app.api.routes import assessments, auth, catalog, challenges, interviews, languages, mentor
from app.core.deps import AppSettings, get_current_user_id
from app.schemas.api import HealthOut

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(catalog.router)

protected = APIRouter(dependencies=[Depends(get_current_user_id)])
protected.include_router(languages.router)
protected.include_router(assessments.router)
protected.include_router(challenges.router)
protected.include_router(interviews.router)
protected.include_router(mentor.router)
api_router.include_router(protected)


@api_router.get("/health", tags=["health"], response_model=HealthOut)
def health(settings: AppSettings) -> HealthOut:
    """Liveness, plus whether an AI provider is configured (the frontend warns up front if not)."""
    return HealthOut(status="ok", ai_configured=bool(settings.llm_api_key), ai_model=settings.llm_model)

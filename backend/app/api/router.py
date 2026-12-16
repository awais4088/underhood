from fastapi import APIRouter

from app.api.routes import assessments, challenges, interviews, languages, mentor

api_router = APIRouter()
api_router.include_router(languages.router)
api_router.include_router(assessments.router)
api_router.include_router(challenges.router)
api_router.include_router(interviews.router)
api_router.include_router(mentor.router)


@api_router.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.ai.client import LLMClient, OpenAICompatibleClient, get_llm
from app.content.registry import ContentRegistry, LanguageTrack, get_registry
from app.core.config import Settings, get_settings
from app.core.db import get_db
from app.core.errors import AuthRequiredError, NotFoundError, TokenExpiredError
from app.core.learner import AIProfile, LearnerProfile
from app.core.rate_limit import SlidingWindowLimiter
from app.core.security import ACCESS, TokenError, TokenExpired, decode_token
from app.models import User, UserOwned

DB = Annotated[Session, Depends(get_db)]
Registry = Annotated[ContentRegistry, Depends(get_registry)]
AppSettings = Annotated[Settings, Depends(get_settings)]

bearer_token = HTTPBearer(auto_error=False, description="The access token from sign-in or refresh.")


def get_current_user_id(
    settings: AppSettings,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_token)],
) -> int:
    """The signed-in user's id, from `Authorization: Bearer <access token>`. Every route outside the
    public allowlist depends on it (api/router.py). An expired token is told apart so the frontend can
    refresh it and retry."""
    if credentials is None:
        raise AuthRequiredError()
    try:
        return decode_token(credentials.credentials, ACCESS, settings).user_id
    except TokenExpired as exc:
        raise TokenExpiredError() from exc
    except TokenError as exc:
        raise AuthRequiredError() from exc


UserId = Annotated[int, Depends(get_current_user_id)]


def get_current_user(db: DB, user_id: UserId) -> User:
    user = db.get(User, user_id)
    if user is None:  # the account was deleted while the token was still valid
        raise AuthRequiredError()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_request_llm(
    user: CurrentUser, base: Annotated[LLMClient, Depends(get_llm)], settings: AppSettings
) -> LLMClient:
    """The AI client for this request. Internal users get the best quality: deeper reasoning, and they
    wait for the main model rather than drop to a smaller fallback one."""
    if user.is_internal and isinstance(base, OpenAICompatibleClient):
        return base.for_best_quality(settings.llm_internal_reasoning_effort)
    return base


LLM = Annotated[LLMClient, Depends(get_request_llm)]


def get_learner(user: CurrentUser) -> AIProfile | None:
    """The AI-relevant part of the user's current learner profile; None before onboarding."""
    return LearnerProfile.model_validate(user.profile).for_ai() if user.profile else None


Learner = Annotated[AIProfile | None, Depends(get_learner)]


def get_auth_limiter(request: Request) -> SlidingWindowLimiter:
    """The app's sign-in/sign-up rate limiter (created in main.py)."""
    return request.app.state.auth_limiter


AuthLimiter = Annotated[SlidingWindowLimiter, Depends(get_auth_limiter)]


def get_onboarding_limiter(request: Request) -> SlidingWindowLimiter:
    """The app's per-user limiter for the chat onboarding's AI calls (created in main.py)."""
    return request.app.state.onboarding_limiter


OnboardingLimiter = Annotated[SlidingWindowLimiter, Depends(get_onboarding_limiter)]


def require_track(registry: ContentRegistry, language_id: str) -> LanguageTrack:
    track = registry.get(language_id)
    if track is None:
        raise NotFoundError("We couldn't find that track. Pick one from the home page.")
    return track


def require_owned[M: UserOwned](db: Session, model: type[M], record_id: int, user_id: int) -> M:
    """Load a user's record by id. Someone else's record is reported as not found."""
    record = db.get(model, record_id)
    if record is None or record.user_id != user_id:
        raise NotFoundError(f"We couldn't find that {model.display_name}. It may have been removed.")
    return record


def get_track(language_id: str, registry: Registry) -> LanguageTrack:
    return require_track(registry, language_id)


Track = Annotated[LanguageTrack, Depends(get_track)]

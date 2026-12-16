"""Accounts: sign-up, sign-in, refresh, sign-out, the current user, the learner profile (with the chat
onboarding and the learner's tracks) and deleting the account (docs/AUTH.md, docs/LEARNING_PATHS.md). The
refresh token travels only in an httpOnly cookie scoped to /api/auth."""

from fastapi import APIRouter, Request, Response

from app.api import serializers as ser
from app.core.config import Settings
from app.core.deps import (
    DB,
    LLM,
    AppSettings,
    AuthLimiter,
    CurrentUser,
    OnboardingLimiter,
    Registry,
    require_track,
)
from app.core.errors import TooManyAttemptsError
from app.schemas import auth as schemas
from app.services import auth as svc
from app.services import enrollment, onboarding

ONBOARDING_LIMIT_MESSAGE = "You've sent a lot of messages in a short time. Wait a bit, then try again."

REFRESH_COOKIE = "underhood_refresh"

router = APIRouter(prefix="/auth", tags=["auth"])


def _cookie_path(settings: Settings) -> str:
    return f"{settings.api_prefix}/auth"


def _session_response(
    response: Response, issued: svc.IssuedSession, settings: Settings
) -> schemas.SessionOut:
    response.set_cookie(
        REFRESH_COOKIE,
        issued.refresh_token,
        max_age=settings.refresh_token_days * 24 * 3600,
        path=_cookie_path(settings),
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )
    return schemas.SessionOut(
        access_token=issued.access_token,
        expires_in=settings.access_token_minutes * 60,
        user=ser.user(issued.user),
    )


def _clear_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        REFRESH_COOKIE,
        path=_cookie_path(settings),
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )


def _check_rate_limit(limiter: AuthLimiter, request: Request, email: str) -> None:
    """Counts every sign-in and sign-up attempt, per client IP and per email."""
    ip = request.client.host if request.client else "unknown"
    retry_after = limiter.hit(f"ip:{ip}", f"email:{email}")
    if retry_after:
        raise TooManyAttemptsError(retry_after)


def _user_agent(request: Request) -> str | None:
    return request.headers.get("user-agent")


@router.post("/signup", response_model=schemas.SessionOut, status_code=201)
def signup(
    body: schemas.SignupIn,
    request: Request,
    response: Response,
    db: DB,
    settings: AppSettings,
    limiter: AuthLimiter,
):
    _check_rate_limit(limiter, request, body.email)
    issued = svc.signup(db, settings, body.name, body.email, body.password, _user_agent(request))
    return _session_response(response, issued, settings)


@router.post("/login", response_model=schemas.SessionOut)
def login(
    body: schemas.LoginIn,
    request: Request,
    response: Response,
    db: DB,
    settings: AppSettings,
    limiter: AuthLimiter,
):
    _check_rate_limit(limiter, request, body.email)
    issued = svc.login(db, settings, body.email, body.password, _user_agent(request))
    return _session_response(response, issued, settings)


@router.post("/refresh", response_model=schemas.SessionOut)
def refresh(request: Request, response: Response, db: DB, settings: AppSettings):
    issued = svc.refresh(db, settings, request.cookies.get(REFRESH_COOKIE), _user_agent(request))
    return _session_response(response, issued, settings)


@router.post("/logout", status_code=204)
def logout(request: Request, db: DB, settings: AppSettings):
    svc.logout(db, settings, request.cookies.get(REFRESH_COOKIE))
    response = Response(status_code=204)
    _clear_cookie(response, settings)
    return response


@router.get("/me", response_model=schemas.UserOut)
def get_me(user: CurrentUser):
    return ser.user(user)


@router.put("/me/last-path", status_code=204)
def set_last_path(body: schemas.LastPathIn, user: CurrentUser, db: DB):
    svc.set_last_path(db, user, body.path)


@router.put("/me/profile", response_model=schemas.UserOut)
def save_profile(body: schemas.ProfileIn, user: CurrentUser, db: DB, registry: Registry):
    return ser.user(svc.save_profile(db, user, body, registry))


@router.post("/me/onboarding/interpret", response_model=schemas.InterpretationOut)
def interpret(
    body: schemas.OnboardingIn, user: CurrentUser, llm: LLM, registry: Registry, limiter: OnboardingLimiter
):
    """Reads the onboarding chat: a draft profile, or one follow-up question. Nothing is saved."""
    retry_after = limiter.hit(f"user:{user.id}")
    if retry_after:
        raise TooManyAttemptsError(retry_after, ONBOARDING_LIMIT_MESSAGE)
    result = onboarding.interpret(llm, registry, [m.model_dump() for m in body.messages])
    return ser.interpretation(result)


@router.post("/me/tracks/{language_id}", status_code=204)
def add_track(language_id: str, user: CurrentUser, db: DB, registry: Registry):
    enrollment.add_track(db, user, registry, require_track(registry, language_id).id)


@router.delete("/me/tracks/{language_id}", status_code=204)
def remove_track(language_id: str, user: CurrentUser, db: DB, registry: Registry):
    enrollment.remove_track(db, user, registry, require_track(registry, language_id).id)


@router.delete("/me", status_code=204)
def delete_account(body: schemas.PasswordIn, user: CurrentUser, db: DB, settings: AppSettings):
    svc.delete_account(db, user, body.password)
    response = Response(status_code=204)
    _clear_cookie(response, settings)
    return response

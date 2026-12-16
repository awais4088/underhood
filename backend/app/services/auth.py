"""Accounts and sessions: sign-up, sign-in, refresh-token rotation, sign-out, the learner profile and
deleting an account. See docs/AUTH.md.

Every refresh rotates the token: the old session is revoked and a new one is issued. Reusing a revoked
refresh token revokes all of the user's sessions (it may have been stolen), except right after a
rotation (REUSE_GRACE_SECONDS): two tabs, or a page that mounts twice, can refresh with the same cookie at
the same moment, and the second one gets a new session too instead of signing the user out everywhere.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.content.registry import ContentRegistry
from app.core.config import TERMS_VERSION, Settings
from app.core.db import Base, utcnow
from app.core.errors import (
    AuthRequiredError,
    EmailTakenError,
    InvalidCredentialsError,
    SessionExpiredError,
    ValidationError,
)
from app.core.learner import LearnerProfile
from app.core.security import (
    REFRESH,
    TokenError,
    burn_password_check,
    create_access_token,
    create_refresh_token,
    decode_token,
    encode_refresh_token,
    hash_password,
    needs_rehash,
    verify_password,
)
from app.models import AuthSession, InterviewSession, InterviewTurn, User
from app.schemas.auth import ProfileIn
from app.services import enrollment, paths

REUSE_GRACE_SECONDS = 15
MAX_USER_AGENT_CHARS = 255


@dataclass
class IssuedSession:
    user: User
    access_token: str
    refresh_token: str
    refresh_expires_at: datetime
    jti: str  # of the new refresh token


def signup(db: Session, settings: Settings, name: str, email: str, password: str, user_agent: str | None):
    """Create the account (terms accepted at the current version) and sign it in."""
    if _user_by_email(db, email) is not None:
        raise EmailTakenError()
    user = User(name=name, email=email, password_hash=hash_password(password), terms_version=TERMS_VERSION)
    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:  # a concurrent sign-up with the same email won
        db.rollback()
        raise EmailTakenError() from exc
    return _issue(db, settings, user, user_agent)


def login(db: Session, settings: Settings, email: str, password: str, user_agent: str | None):
    """Same error, and about the same time, for an unknown email and a wrong password."""
    user = _user_by_email(db, email)
    if user is None:
        burn_password_check(password)
        raise InvalidCredentialsError()
    if not verify_password(user.password_hash, password):
        raise InvalidCredentialsError()
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)
    return _issue(db, settings, user, user_agent)


def refresh(db: Session, settings: Settings, refresh_token: str | None, user_agent: str | None):
    """Rotate: revoke the presented session and issue a new one."""
    claims = _refresh_claims(refresh_token, settings)
    now = utcnow()
    session = db.scalar(select(AuthSession).where(AuthSession.jti == claims.jti))
    if session is None or session.user_id != claims.user_id or session.expires_at <= now:
        raise SessionExpiredError()
    if session.revoked_at is not None:
        if now - session.revoked_at > timedelta(seconds=REUSE_GRACE_SECONDS) or not _was_rotated(db, session):
            _revoke_all(db, session.user_id, now)
            db.commit()
            raise SessionExpiredError()
    else:
        session.revoked_at = now
    user = db.get(User, session.user_id)
    if user is None:
        raise SessionExpiredError()
    issued = _issue(db, settings, user, user_agent, commit=False)
    if session.replaced_by is None:
        session.replaced_by = issued.jti
    db.commit()
    return issued


def logout(db: Session, settings: Settings, refresh_token: str | None) -> None:
    """Revoke the session of this refresh token, if it is still valid. Never fails."""
    try:
        claims = _refresh_claims(refresh_token, settings)
    except SessionExpiredError:
        return
    db.execute(
        update(AuthSession)
        .where(AuthSession.jti == claims.jti, AuthSession.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    db.commit()


def get_user(db: Session, user_id: int) -> User:
    """The signed-in user. A token for an account that no longer exists counts as signed out."""
    user = db.get(User, user_id)
    if user is None:
        raise AuthRequiredError()
    return user


def set_last_path(db: Session, user: User, path: str) -> None:
    user.last_path = path
    db.commit()


def save_profile(db: Session, user: User, answers: ProfileIn, registry: ContentRegistry) -> User:
    """Create or replace the learner profile, add the chosen tracks and note the subjects asked for that
    we don't offer. Attempts already started keep the profile they started with (services/learners.py);
    lessons already opened keep their audience band (services/lessons.py). A change the AI would see
    deletes the learning paths of tracks not started yet, so they are rebuilt for the new profile."""
    unknown = [t for t in answers.tracks or [] if registry.get(t) is None]
    if unknown:
        raise ValidationError("Pick tracks from the list.")
    before = learner_profile(user)
    fields = _profile_fields(answers, before)
    if fields["heard_from"] != "other":
        fields["heard_from_other"] = None
    profile = LearnerProfile(**fields, completed_at=utcnow())
    user.profile = profile.model_dump(mode="json")
    if before is not None and before.for_ai() != profile.for_ai():
        paths.delete_unstarted_paths(db, user.id)
    if answers.tracks:
        enrollment.choose_tracks(db, user, answers.tracks)
    if answers.requested_unavailable:
        enrollment.record_requests(db, user, answers.requested_unavailable)
    db.commit()
    return user


KEPT_WHEN_OMITTED = ("notes", "about", "summary", "heard_from", "heard_from_other")


def _profile_fields(answers: ProfileIn, before: LearnerProfile | None) -> dict:
    """The new profile's fields. Optional fields left out of the request keep their saved values (null
    clears them); a changed `about` without a new `summary` clears the summary, which described the old
    words."""
    sent = answers.model_fields_set
    fields = answers.model_dump(include={"goal", "experience", "focus", *KEPT_WHEN_OMITTED})
    if before is not None:
        for name in KEPT_WHEN_OMITTED:
            if name not in sent:
                fields[name] = getattr(before, name)
        if "about" in sent and answers.about != before.about and "summary" not in sent:
            fields["summary"] = None
    return fields


def learner_profile(user: User) -> LearnerProfile | None:
    return LearnerProfile.model_validate(user.profile) if user.profile else None


def delete_account(db: Session, user: User, password: str) -> None:
    """Delete the user and everything they own, in one transaction. Shared lesson caches stay."""
    if not verify_password(user.password_hash, password):
        raise InvalidCredentialsError("That password isn't right. Check it and try again.")
    session_ids = select(InterviewSession.id).where(InterviewSession.user_id == user.id)
    db.execute(delete(InterviewTurn).where(InterviewTurn.session_id.in_(session_ids)))
    for model in user_owned_models():
        db.execute(delete(model).where(model.user_id == user.id))
    db.execute(delete(User).where(User.id == user.id))
    db.commit()


def user_owned_models() -> list[type]:
    """Every mapped table with a user_id column (UserOwned tables and auth_sessions)."""
    return [m.class_ for m in Base.registry.mappers if "user_id" in m.columns]


# ---------------------------------------------------------------- helpers


def _user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


def _issue(
    db: Session, settings: Settings, user: User, user_agent: str | None, *, commit: bool = True
) -> IssuedSession:
    now = utcnow()
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id, AuthSession.expires_at <= now))
    claims = create_refresh_token(user.id, settings, now)
    db.add(
        AuthSession(
            jti=claims.jti,
            user_id=user.id,
            expires_at=claims.expires_at,
            user_agent=(user_agent or "")[:MAX_USER_AGENT_CHARS] or None,
        )
    )
    if commit:
        db.commit()
    return IssuedSession(
        user=user,
        access_token=create_access_token(user.id, settings, now),
        refresh_token=encode_refresh_token(claims, settings, now),
        refresh_expires_at=claims.expires_at,
        jti=claims.jti,
    )


def _refresh_claims(refresh_token: str | None, settings: Settings):
    if not refresh_token:
        raise SessionExpiredError()
    try:
        return decode_token(refresh_token, REFRESH, settings)
    except TokenError as exc:  # includes TokenExpired
        raise SessionExpiredError() from exc


def _was_rotated(db: Session, session: AuthSession) -> bool:
    """Revoked by a refresh (not by sign-out or reuse detection), and its replacement is still valid."""
    if session.replaced_by is None:
        return False
    replacement = db.scalar(select(AuthSession).where(AuthSession.jti == session.replaced_by))
    return replacement is not None and replacement.revoked_at is None


def _revoke_all(db: Session, user_id: int, now: datetime) -> None:
    db.execute(
        update(AuthSession)
        .where(AuthSession.user_id == user_id, AuthSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )

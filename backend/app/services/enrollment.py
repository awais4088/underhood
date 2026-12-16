"""The learner's tracks (docs/LEARNING_PATHS.md, "Chosen tracks").

A learner's tracks are their `user_tracks` rows. Learners with a profile from before tracks could be chosen
have no rows: for them the tracks they have progress in count as theirs, or every track if they have
none, so nobody loses access. The first change to such an account's tracks writes that set down first.
Internal users, and learners who haven't onboarded yet (no profile, nothing chosen), have every track.

Subjects a learner asked for that we don't offer are kept in `track_requests` (demand for new tracks).
They are never sent to the AI.
"""

from collections.abc import Iterable

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.content.registry import ContentRegistry
from app.core.errors import LastTrackError, TrackInUseError
from app.models import TrackRequest, User, UserTrack
from app.services.activity import started_language_ids

MAX_REQUESTS_PER_SAVE = 5


def _rows(db: Session, user_id: int) -> set[str]:
    return set(db.scalars(select(UserTrack.language_id).where(UserTrack.user_id == user_id)))


def enrolled_ids(db: Session, user: User | None, registry: ContentRegistry) -> set[str]:
    """Ids of the learner's tracks (only tracks that exist)."""
    known = {t.id for t in registry.languages}
    return {language_id for language_id in known if is_enrolled(db, user, language_id)}


def is_enrolled(db: Session, user: User | None, language_id: str) -> bool:
    """Whether one track is the learner's (see enrolled_ids)."""
    if user is None or user.is_internal:
        return True
    rows = _rows(db, user.id)
    if not rows and user.profile is None:
        return True
    if rows:
        return language_id in rows
    started = started_language_ids(db, user.id)
    return not started or language_id in started


def _materialize(db: Session, user: User, registry: ContentRegistry) -> set[str]:
    """Write down the implicit tracks of an account without rows, before changing them."""
    rows = _rows(db, user.id)
    if rows:
        return rows
    implicit = enrolled_ids(db, user, registry)
    db.add_all(UserTrack(user_id=user.id, language_id=language_id) for language_id in sorted(implicit))
    db.flush()
    return implicit


def _add(db: Session, user_id: int, language_ids: Iterable[str], existing: set[str]) -> None:
    for language_id in language_ids:
        if language_id not in existing:
            db.add(UserTrack(user_id=user_id, language_id=language_id))
            existing.add(language_id)


def add_track(db: Session, user: User, registry: ContentRegistry, language_id: str) -> None:
    """Idempotent. A concurrent add of the same track is fine."""
    existing = _materialize(db, user, registry)
    _add(db, user.id, [language_id], existing)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()


def remove_track(db: Session, user: User, registry: ContentRegistry, language_id: str) -> None:
    """Only a track without progress can be removed, and never the last one."""
    if language_id in started_language_ids(db, user.id):
        raise TrackInUseError()
    existing = _materialize(db, user, registry)
    if language_id not in existing:
        db.commit()
        return
    if len(existing) == 1:
        raise LastTrackError()
    db.execute(delete(UserTrack).where(UserTrack.user_id == user.id, UserTrack.language_id == language_id))
    db.commit()


def choose_tracks(db: Session, user: User, language_ids: list[str]) -> None:
    """The tracks picked in onboarding (or the profile settings): added to the ones the learner already
    has rows for, together with every track they have progress in. Nothing is removed. The caller
    commits."""
    existing = _rows(db, user.id)
    _add(db, user.id, [*language_ids, *sorted(started_language_ids(db, user.id))], existing)


def record_requests(db: Session, user: User, subjects: list[str]) -> None:
    """Subjects asked for that we don't offer. Each subject is kept once per learner. The caller commits."""
    known = {
        s.lower() for s in db.scalars(select(TrackRequest.subject).where(TrackRequest.user_id == user.id))
    }
    for subject in subjects[:MAX_REQUESTS_PER_SAVE]:
        if subject.lower() not in known:
            db.add(TrackRequest(user_id=user.id, subject=subject))
            known.add(subject.lower())

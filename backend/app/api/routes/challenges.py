from fastapi import APIRouter

from app.api import serializers as ser
from app.core.deps import (
    DB,
    LLM,
    AppSettings,
    Learner,
    Registry,
    Track,
    UserId,
    require_owned,
    require_track,
)
from app.models import ChallengeAttempt
from app.schemas import api
from app.services import challenges as svc
from app.services.progress import build_track_state, require_topic

router = APIRouter(tags=["challenges"])


@router.post(
    "/languages/{language_id}/topics/{topic_id}/challenges",
    response_model=api.ChallengeOut,
    status_code=201,
)
def start_challenge(
    topic_id: str, track: Track, db: DB, llm: LLM, user_id: UserId, learner: Learner, settings: AppSettings
):
    return ser.challenge(svc.start_challenge(db, llm, user_id, track, topic_id, settings, learner))


@router.get("/languages/{language_id}/topics/{topic_id}/challenges", response_model=list[api.ChallengeOut])
def list_challenges(topic_id: str, track: Track, db: DB, user_id: UserId, settings: AppSettings):
    require_topic(build_track_state(db, user_id, track, settings), topic_id)
    return [ser.challenge(c) for c in svc.list_challenges(db, user_id, track.id, topic_id)]


@router.get("/challenges/{attempt_id}", response_model=api.ChallengeOut)
def get_challenge(attempt_id: int, db: DB, user_id: UserId):
    return ser.challenge(require_owned(db, ChallengeAttempt, attempt_id, user_id))


@router.post("/challenges/{attempt_id}/submit", response_model=api.ChallengeOut)
def submit_challenge(
    attempt_id: int, body: api.ChallengeSubmit, db: DB, llm: LLM, user_id: UserId, registry: Registry
):
    attempt = require_owned(db, ChallengeAttempt, attempt_id, user_id)
    track = require_track(registry, attempt.language_id)
    return ser.challenge(
        svc.submit_challenge(db, llm, track, attempt, body.code, body.tests_passed, body.tests_total)
    )


@router.post("/challenges/{attempt_id}/abandon", response_model=api.ChallengeOut)
def abandon_challenge(attempt_id: int, db: DB, user_id: UserId):
    attempt = require_owned(db, ChallengeAttempt, attempt_id, user_id)
    return ser.challenge(svc.abandon_challenge(db, attempt))

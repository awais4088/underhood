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
from app.models import AssessmentAttempt
from app.schemas import api
from app.services import assessments as svc
from app.services.progress import build_track_state, require_topic

router = APIRouter(tags=["assessments"])


@router.post(
    "/languages/{language_id}/topics/{topic_id}/assessments",
    response_model=api.AssessmentOut,
    status_code=201,
)
def start_assessment(
    topic_id: str, track: Track, db: DB, llm: LLM, user_id: UserId, learner: Learner, settings: AppSettings
):
    attempt = svc.start_assessment(db, llm, user_id, track, topic_id, settings, learner)
    return ser.assessment(attempt, settings)


@router.get(
    "/languages/{language_id}/topics/{topic_id}/assessments",
    response_model=list[api.AssessmentAttemptSummary],
)
def list_assessments(topic_id: str, track: Track, db: DB, user_id: UserId, settings: AppSettings):
    require_topic(build_track_state(db, user_id, track, settings), topic_id)
    return [ser.assessment_summary(a) for a in svc.list_assessments(db, user_id, track.id, topic_id)]


@router.get("/assessments/{attempt_id}", response_model=api.AssessmentOut)
def get_assessment(attempt_id: int, db: DB, user_id: UserId, settings: AppSettings):
    return ser.assessment(require_owned(db, AssessmentAttempt, attempt_id, user_id), settings)


@router.post("/assessments/{attempt_id}/submit", response_model=api.AssessmentOut)
def submit_assessment(
    attempt_id: int,
    body: api.AssessmentSubmit,
    db: DB,
    llm: LLM,
    user_id: UserId,
    registry: Registry,
    settings: AppSettings,
):
    attempt = require_owned(db, AssessmentAttempt, attempt_id, user_id)
    track = require_track(registry, attempt.language_id)
    svc.submit_assessment(db, llm, attempt, body.answers, track, settings)
    return ser.assessment(attempt, settings)


@router.post("/assessments/{attempt_id}/abandon", response_model=api.AssessmentOut)
def abandon_assessment(attempt_id: int, db: DB, user_id: UserId, settings: AppSettings):
    attempt = require_owned(db, AssessmentAttempt, attempt_id, user_id)
    return ser.assessment(svc.abandon_assessment(db, attempt), settings)

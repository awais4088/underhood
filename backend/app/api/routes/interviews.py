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
from app.models import InterviewSession
from app.schemas import api
from app.services import interviews as svc

router = APIRouter(tags=["interviews"])


@router.post("/languages/{language_id}/interviews", response_model=api.InterviewOut, status_code=201)
def start_interview(
    body: api.InterviewStart,
    track: Track,
    db: DB,
    llm: LLM,
    user_id: UserId,
    learner: Learner,
    settings: AppSettings,
):
    session = svc.start_interview(db, llm, user_id, track, body.topic_ids, settings, learner)
    return ser.interview(session, track)


@router.get("/languages/{language_id}/interviews", response_model=list[api.InterviewSummaryOut])
def list_interviews(
    track: Track, db: DB, user_id: UserId, topic_id: str | None = None, status: str | None = None
):
    sessions = svc.list_interviews(db, user_id, track.id, topic_id=topic_id, status=status)
    return [ser.interview_summary(s, track) for s in sessions]


@router.get("/interviews/{session_id}", response_model=api.InterviewOut)
def get_interview(session_id: int, db: DB, user_id: UserId, registry: Registry):
    session = require_owned(db, InterviewSession, session_id, user_id)
    return ser.interview(session, require_track(registry, session.language_id))


@router.post("/interviews/{session_id}/answer", response_model=api.InterviewOut)
def answer_interview(
    session_id: int,
    body: api.InterviewAnswer,
    db: DB,
    llm: LLM,
    user_id: UserId,
    registry: Registry,
    settings: AppSettings,
):
    session = require_owned(db, InterviewSession, session_id, user_id)
    track = require_track(registry, session.language_id)
    svc.answer_interview(db, llm, session, track, body.content, settings)
    return ser.interview(session, track)


@router.post("/interviews/{session_id}/continue", response_model=api.InterviewOut)
def continue_interview(
    session_id: int, db: DB, llm: LLM, user_id: UserId, registry: Registry, settings: AppSettings
):
    """Retry the next step (question or evaluation) after an AI error."""
    session = require_owned(db, InterviewSession, session_id, user_id)
    track = require_track(registry, session.language_id)
    svc.continue_interview(db, llm, session, track, settings)
    return ser.interview(session, track)


@router.post("/interviews/{session_id}/abandon", response_model=api.InterviewOut)
def abandon_interview(session_id: int, db: DB, user_id: UserId, registry: Registry):
    session = require_owned(db, InterviewSession, session_id, user_id)
    svc.abandon_interview(db, session)
    return ser.interview(session, require_track(registry, session.language_id))

"""Concept interviews: one question at a time, then a scored evaluation.

Only completed interviews count toward scores. Abandoned ones are kept in history
but ignored by scoring. Each interview is a separate attempt.
"""

from statistics import mean

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.client import LLMClient, Message, complete_json, complete_text
from app.ai.payloads import EvaluationReply, parse_evaluation, require_text
from app.ai.prompts import COMPETENCIES, candidate_message, evaluation_messages, interviewer_system_prompt
from app.content.registry import LanguageTrack, TopicRef
from app.core.config import Settings
from app.core.db import utcnow
from app.core.errors import ConflictError
from app.core.learner import AIProfile
from app.models import AttemptStatus, InterviewSession, InterviewTurn
from app.services.learners import save_snapshot, snapshot_for
from app.services.progress import build_track_state, require_interviewable
from app.services.scoring import round_score

INTERVIEWER, CANDIDATE = "interviewer", "candidate"
INTERVIEWER_TEMPERATURE = 0.6
EVALUATION_TEMPERATURE = 0.2
OPENING_MESSAGE = "I'm ready. Please start the interview."


def start_interview(
    db: Session,
    llm: LLMClient,
    user_id: int,
    track: LanguageTrack,
    topic_ids: list[str],
    settings: Settings,
    learner: AIProfile | None = None,
) -> InterviewSession:
    """Create an interview with its first question. Nothing is saved if the AI call fails. The learner's
    current profile is kept with the interview and used for every later question and the evaluation."""
    state = build_track_state(db, user_id, track, settings)
    topic_ids = list(dict.fromkeys(topic_ids))  # dedupe, keep order
    for topic_id in topic_ids:
        require_interviewable(state, topic_id)

    session = InterviewSession(
        user_id=user_id,
        language_id=track.id,
        topic_ids=topic_ids,
        max_questions=min(
            settings.interview_questions_per_concept * len(topic_ids), settings.interview_max_questions
        ),
    )
    _ask_next_question(llm, session, track, learner)
    db.add(session)
    save_snapshot(db, session, learner)
    db.commit()
    return session


def answer_interview(
    db: Session,
    llm: LLMClient,
    session: InterviewSession,
    track: LanguageTrack,
    content: str,
    settings: Settings,
) -> InterviewSession:
    _require_in_progress(session)
    if not _waiting_for_candidate(session):
        raise ConflictError("The interviewer is still replying. Reload the page to see the next question.")
    _add_turn(session, CANDIDATE, content)
    _save_turns(db)  # keep the answer even if the AI call below fails
    return continue_interview(db, llm, session, track, settings)


def continue_interview(
    db: Session, llm: LLMClient, session: InterviewSession, track: LanguageTrack, settings: Settings
) -> InterviewSession:
    """Produce the next step: the next question, or the evaluation once all questions are answered.
    Safe to call again after an AI failure."""
    _require_in_progress(session)
    if _waiting_for_candidate(session):
        return session
    learner = snapshot_for(db, session)
    if session.questions_asked >= session.max_questions:
        _evaluate(llm, session, track, settings, learner)
    else:
        _ask_next_question(llm, session, track, learner)
    _save_turns(db)
    return session


def abandon_interview(db: Session, session: InterviewSession) -> InterviewSession:
    _require_in_progress(session)
    session.status = AttemptStatus.abandoned
    session.completed_at = utcnow()
    db.commit()
    return session


def list_interviews(
    db: Session, user_id: int, language_id: str, topic_id: str | None = None, status: str | None = None
) -> list[InterviewSession]:
    """Interview history, newest first, optionally for one concept or status."""
    query = (
        select(InterviewSession)
        .where(InterviewSession.user_id == user_id, InterviewSession.language_id == language_id)
        .order_by(InterviewSession.created_at.desc(), InterviewSession.id.desc())
    )
    if status:
        query = query.where(InterviewSession.status == status)
    sessions = db.scalars(query).all()
    return [s for s in sessions if topic_id in s.topic_ids] if topic_id else list(sessions)


def readiness(score: float, settings: Settings) -> str:
    if score >= settings.interview_ready_threshold:
        return "ready"
    if score >= settings.interview_almost_ready_threshold:
        return "almost_ready"
    return "not_ready"


# ---------------------------------------------------------------- steps


def _ask_next_question(
    llm: LLMClient, session: InterviewSession, track: LanguageTrack, learner: AIProfile | None
) -> None:
    system = interviewer_system_prompt(
        track, _refs(track, session), session.questions_asked, session.max_questions, learner=learner
    )
    messages: list[Message] = [
        {"role": "system", "content": system},
        {"role": "user", "content": OPENING_MESSAGE},
        *(_chat_message(t) for t in session.turns),
    ]
    question = require_text(
        complete_text(llm, messages, temperature=INTERVIEWER_TEMPERATURE), "interview question"
    )
    _add_turn(session, INTERVIEWER, question)


def _chat_message(turn: InterviewTurn) -> Message:
    """Interviewer turns are the AI's own words; candidate turns are sent as JSON data."""
    if turn.role == INTERVIEWER:
        return {"role": "assistant", "content": turn.content}
    return {"role": "user", "content": candidate_message(turn.content)}


def _evaluate(
    llm: LLMClient,
    session: InterviewSession,
    track: LanguageTrack,
    settings: Settings,
    learner: AIProfile | None,
) -> None:
    """Score the interview and complete it. See docs/SCORING.md, "Interviews"."""
    refs = _refs(track, session)
    transcript = [{"role": t.role, "content": t.content} for t in session.turns]
    data = complete_json(
        llm, evaluation_messages(track, refs, transcript, learner=learner), temperature=EVALUATION_TEMPERATURE
    )
    reply = parse_evaluation(data, COMPETENCIES, [r.topic.id for r in refs])

    overall = mean(reply.competencies.values())  # plain average, so it is easy to explain
    session.evaluation = {
        "overall_score": round_score(overall),
        "readiness": readiness(overall, settings),
        "competencies": {k: round_score(v) for k, v in reply.competencies.items()},
        "topic_scores": _topic_scores(refs, reply, overall),
        "summary": reply.summary,
        "strengths": reply.strengths,
        "weaknesses": reply.weaknesses,
        "incorrect_or_incomplete": [item.model_dump() for item in reply.incorrect_or_incomplete],
        "ideal_answers": [item.model_dump() for item in reply.ideal_answers],
        "recommendations": reply.recommendations,
    }
    session.score = round_score(overall)
    session.status = AttemptStatus.completed
    session.completed_at = utcnow()


def _topic_scores(refs: list[TopicRef], reply: EvaluationReply, overall: float) -> list[dict]:
    """A single concept scores the competency average; several concepts each get the
    evaluator's own score for that concept (parse_evaluation made sure all are present)."""
    if len(refs) == 1:
        return [{"topic_id": refs[0].topic.id, "score": round_score(overall)}]
    return [{"topic_id": s.topic_id, "score": round_score(s.score)} for s in reply.topic_scores]


# ---------------------------------------------------------------- helpers


def _save_turns(db: Session) -> None:
    """Commit; a concurrent request that already added a turn at the same position wins."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "This interview changed in another tab. Reload the page to see the latest."
        ) from exc


def _refs(track: LanguageTrack, session: InterviewSession) -> list[TopicRef]:
    return [r for r in (track.get_topic(t) for t in session.topic_ids) if r]


def _waiting_for_candidate(session: InterviewSession) -> bool:
    return bool(session.turns) and session.turns[-1].role == INTERVIEWER


def _add_turn(session: InterviewSession, role: str, content: str) -> None:
    session.turns.append(InterviewTurn(position=len(session.turns), role=role, content=content))


def _require_in_progress(session: InterviewSession) -> None:
    if session.status != AttemptStatus.in_progress:
        raise ConflictError("This interview has already ended. Start a new one to keep practicing.")

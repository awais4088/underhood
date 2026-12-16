import logging
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.client import AIReplyCutOffError, LLMClient
from app.ai.payloads import require_text
from app.ai.prompts import lesson_messages
from app.ai.style import humanize
from app.content.registry import LanguageTrack, TopicRef
from app.models import Lesson

LESSON_TEMPERATURE = 0.5

logger = logging.getLogger(__name__)


@dataclass
class LessonContent:
    content: str
    source: str  # "authored" | "ai"


def get_lesson(db: Session, llm: LLMClient, track: LanguageTrack, ref: TopicRef) -> LessonContent:
    """Hand-written lessons win. Otherwise generate one with AI once and cache it."""
    authored = track.authored_lesson(ref.topic.id)
    if authored:
        return LessonContent(authored, "authored")
    cached = _cached_lesson(db, track, ref)
    if cached:
        # Lessons stored before the writing-style clean-up existed get it when shown.
        return LessonContent(humanize(cached.content), "ai")
    return _cache_first_lesson(db, track, ref, _generate(llm, track, ref), llm.model)


def regenerate_lesson(db: Session, llm: LLMClient, track: LanguageTrack, ref: TopicRef) -> LessonContent:
    """Replace the cached AI lesson with a new one. A hand-written lesson is never replaced."""
    authored = track.authored_lesson(ref.topic.id)
    if authored:
        return LessonContent(authored, "authored")
    content = _generate(llm, track, ref)
    cached = _cached_lesson(db, track, ref)
    if cached is None:
        return _cache_first_lesson(db, track, ref, content, llm.model)
    cached.content, cached.model = content, llm.model
    db.commit()
    return LessonContent(content, "ai")


def _generate(llm: LLMClient, track: LanguageTrack, ref: TopicRef) -> str:
    """A lesson cut off at the model's output limit is never shown: it is written again, once, with
    the condensed prompt (shorter, fewer examples, still complete)."""
    try:
        reply = llm.complete(lesson_messages(track, ref), temperature=LESSON_TEMPERATURE)
    except AIReplyCutOffError as exc:
        logger.warning("Lesson %s/%s was cut off (%s); writing a condensed one", track.id, ref.topic.id, exc)
        reply = llm.complete(lesson_messages(track, ref, condensed=True), temperature=LESSON_TEMPERATURE)
    return require_text(reply, "lesson")


def _cache_first_lesson(
    db: Session, track: LanguageTrack, ref: TopicRef, content: str, model: str
) -> LessonContent:
    """Store a topic's first AI lesson. If another request stored one meanwhile, theirs wins."""
    db.add(Lesson(language_id=track.id, topic_id=ref.topic.id, content=content, model=model))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        winner = _cached_lesson(db, track, ref)
        if winner is None:
            raise
        return LessonContent(humanize(winner.content), "ai")
    return LessonContent(content, "ai")


def _cached_lesson(db: Session, track: LanguageTrack, ref: TopicRef) -> Lesson | None:
    return db.scalar(select(Lesson).where(Lesson.language_id == track.id, Lesson.topic_id == ref.topic.id))

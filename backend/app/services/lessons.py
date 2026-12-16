"""Lessons: hand-written ones win; otherwise an AI lesson per audience band, generated once and shared by
every learner in that band (app.core.learner.AudienceBand).

A learner keeps the band they first saw a topic's lesson in (`UserLesson`), so changing their profile
only affects topics they haven't opened yet. Rows of the older `lessons` table (from before bands existed)
serve as the intermediate variant until an intermediate variant is written.
"""

import logging
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.client import AIReplyCutOffError, LLMClient, model_used
from app.ai.payloads import require_text
from app.ai.prompts import lesson_messages
from app.ai.style import humanize
from app.content.registry import LanguageTrack, TopicRef
from app.core.learner import AIProfile, AudienceBand, audience_band
from app.models import Lesson, LessonVariant, User, UserLesson

LESSON_TEMPERATURE = 0.5

logger = logging.getLogger(__name__)
# A complete-edition lesson is long and written with deeper reasoning, which also counts as output.
COMPLETE_LESSON_MAX_TOKENS = 16000


@dataclass
class LessonContent:
    content: str
    source: str  # "authored" | "ai"


def get_lesson(
    db: Session,
    llm: LLMClient,
    track: LanguageTrack,
    ref: TopicRef,
    user_id: int | None = None,
    learner: AIProfile | None = None,
) -> LessonContent:
    """Hand-written lessons win. Otherwise the AI lesson for the learner's band, generated once and
    cached. The first view records the band for this user and topic."""
    authored = track.authored_lesson(ref.topic.id)
    if authored:
        return LessonContent(authored, "authored")
    band = _band(db, user_id, track, ref, learner)
    cached = _cached_lesson(db, track, ref, band)
    if cached:
        # Lessons stored before the writing-style clean-up existed get it when shown.
        lesson = LessonContent(humanize(cached.content), "ai")
    else:
        lesson = _cache_first_lesson(db, track, ref, band, _generate(llm, track, ref, band), model_used(llm))
    _record_view(db, user_id, track, ref, band)
    return lesson


def regenerate_lesson(
    db: Session,
    llm: LLMClient,
    track: LanguageTrack,
    ref: TopicRef,
    user_id: int | None = None,
    learner: AIProfile | None = None,
) -> LessonContent:
    """Replace the cached AI lesson of the user's band with a new one. A hand-written lesson is never
    replaced."""
    authored = track.authored_lesson(ref.topic.id)
    if authored:
        return LessonContent(authored, "authored")
    band = _band(db, user_id, track, ref, learner)
    content = _generate(llm, track, ref, band)
    variant = _variant(db, track, ref, band)
    if variant is None:
        lesson = _cache_first_lesson(db, track, ref, band, content, model_used(llm))
    else:
        variant.content, variant.model = content, model_used(llm)
        db.commit()
        lesson = LessonContent(content, "ai")
    _record_view(db, user_id, track, ref, band)
    return lesson


def _band(
    db: Session, user_id: int | None, track: LanguageTrack, ref: TopicRef, learner: AIProfile | None
) -> AudienceBand:
    """The band recorded at the user's first view of this lesson, else the one from their profile.
    Internal users always get the complete edition, the best version we can write."""
    if user_id is not None:
        user = db.get(User, user_id)
        if user is not None and user.is_internal:
            return AudienceBand.complete
        seen = _user_lesson(db, user_id, track, ref)
        if seen is not None:
            return AudienceBand(seen.audience)
    return audience_band(learner)


def _record_view(db: Session, user_id: int | None, track: LanguageTrack, ref: TopicRef, band: AudienceBand):
    if user_id is None or _user_lesson(db, user_id, track, ref) is not None:
        return
    db.add(UserLesson(user_id=user_id, language_id=track.id, topic_id=ref.topic.id, audience=band.value))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()  # a concurrent request recorded it first


def _generate(llm: LLMClient, track: LanguageTrack, ref: TopicRef, band: AudienceBand) -> str:
    """A lesson cut off at the model's output limit is never shown: it is written again, once, with
    the condensed prompt (shorter, fewer examples, still complete)."""
    options = {"max_tokens": COMPLETE_LESSON_MAX_TOKENS} if band == AudienceBand.complete else {}
    try:
        reply = llm.complete(
            lesson_messages(track, ref, audience=band), temperature=LESSON_TEMPERATURE, **options
        )
    except AIReplyCutOffError as exc:
        logger.warning("Lesson %s/%s was cut off (%s); writing a condensed one", track.id, ref.topic.id, exc)
        reply = llm.complete(
            lesson_messages(track, ref, condensed=True, audience=band),
            temperature=LESSON_TEMPERATURE,
            **options,
        )
    return require_text(reply, "lesson")


def _cache_first_lesson(
    db: Session, track: LanguageTrack, ref: TopicRef, band: AudienceBand, content: str, model: str
) -> LessonContent:
    """Store a band's first AI lesson for a topic. If another request stored one meanwhile, theirs wins."""
    db.add(
        LessonVariant(
            language_id=track.id, topic_id=ref.topic.id, audience=band.value, content=content, model=model
        )
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        winner = _variant(db, track, ref, band)
        if winner is None:
            raise
        return LessonContent(humanize(winner.content), "ai")
    return LessonContent(content, "ai")


def _cached_lesson(
    db: Session, track: LanguageTrack, ref: TopicRef, band: AudienceBand
) -> LessonVariant | Lesson | None:
    variant = _variant(db, track, ref, band)
    if variant is None and band == AudienceBand.intermediate:
        return db.scalar(
            select(Lesson).where(Lesson.language_id == track.id, Lesson.topic_id == ref.topic.id)
        )
    return variant


def _variant(db: Session, track: LanguageTrack, ref: TopicRef, band: AudienceBand) -> LessonVariant | None:
    return db.scalar(
        select(LessonVariant).where(
            LessonVariant.language_id == track.id,
            LessonVariant.topic_id == ref.topic.id,
            LessonVariant.audience == band.value,
        )
    )


def _user_lesson(db: Session, user_id: int, track: LanguageTrack, ref: TopicRef) -> UserLesson | None:
    return db.scalar(
        select(UserLesson).where(
            UserLesson.user_id == user_id,
            UserLesson.language_id == track.id,
            UserLesson.topic_id == ref.topic.id,
        )
    )

from fastapi import APIRouter

from app.api import serializers as ser
from app.core.deps import DB, LLM, AppSettings, CurrentUser, Learner, Registry, Track, UserId
from app.core.errors import TrackNotAddedError
from app.schemas import api
from app.services import enrollment, lessons, paths, progress

router = APIRouter(prefix="/languages", tags=["languages"])


@router.get("", response_model=list[api.LanguageSummaryOut])
def list_languages(db: DB, user_id: UserId, registry: Registry, settings: AppSettings):
    states = (progress.build_track_state(db, user_id, t, settings) for t in registry.languages)
    return [ser.language_summary(state, settings) for state in states]


@router.get("/{language_id}", response_model=api.LanguageDetailOut)
def get_language(track: Track, db: DB, user_id: UserId, settings: AppSettings):
    return ser.language_detail(progress.build_track_state(db, user_id, track, settings), settings)


# Personal learning paths (docs/LEARNING_PATHS.md). Internal users and learners without a profile get the
# full track ({"kind": "full"}), never a 404.


def _require_enrolled(db: DB, user: CurrentUser, track: Track) -> None:
    if not enrollment.is_enrolled(db, user, track.id):
        raise TrackNotAddedError()


@router.get("/{language_id}/path", response_model=api.PathOut)
def get_path(track: Track, db: DB, user: CurrentUser):
    _require_enrolled(db, user, track)
    return ser.path(track, paths.require_path(db, user, track))


@router.post("/{language_id}/path", response_model=api.PathOut)
def build_path(track: Track, db: DB, llm: LLM, user: CurrentUser):
    _require_enrolled(db, user, track)
    return ser.path(track, paths.build_path(db, llm, user, track))


@router.get("/{language_id}/evaluation", response_model=api.EvaluationOut)
def get_evaluation(track: Track, db: DB, user_id: UserId, settings: AppSettings):
    return ser.evaluation(progress.build_track_state(db, user_id, track, settings).evaluation)


@router.get("/{language_id}/topics/{topic_id}", response_model=api.TopicDetailOut)
def get_topic(
    topic_id: str, track: Track, db: DB, user_id: UserId, registry: Registry, settings: AppSettings
):
    state = progress.build_track_state(db, user_id, track, settings)
    concept = progress.require_topic(state, topic_id)
    return ser.topic_detail(state, concept, registry.equivalents(track, concept.ref))


# A locked topic is fully locked: no lesson (so no AI call), no "mark as read". `require_unlocked`
# runs before anything else and answers 403 with code "locked", naming the topic to complete first.


@router.get("/{language_id}/topics/{topic_id}/lesson", response_model=api.LessonOut)
def get_lesson(
    topic_id: str, track: Track, db: DB, llm: LLM, user_id: UserId, learner: Learner, settings: AppSettings
):
    concept = progress.require_unlocked(progress.build_track_state(db, user_id, track, settings), topic_id)
    lesson = lessons.get_lesson(db, llm, track, concept.ref, user_id, learner)
    return api.LessonOut(content=lesson.content, source=lesson.source)


@router.post("/{language_id}/topics/{topic_id}/lesson/regenerate", response_model=api.LessonOut)
def regenerate_lesson(
    topic_id: str, track: Track, db: DB, llm: LLM, user_id: UserId, learner: Learner, settings: AppSettings
):
    concept = progress.require_unlocked(progress.build_track_state(db, user_id, track, settings), topic_id)
    lesson = lessons.regenerate_lesson(db, llm, track, concept.ref, user_id, learner)
    return api.LessonOut(content=lesson.content, source=lesson.source)


@router.put("/{language_id}/topics/{topic_id}/learned", status_code=204)
def mark_learned(topic_id: str, track: Track, db: DB, user_id: UserId, settings: AppSettings):
    progress.require_unlocked(progress.build_track_state(db, user_id, track, settings), topic_id)
    progress.mark_learned(db, user_id, track.id, topic_id)


@router.delete("/{language_id}/topics/{topic_id}/learned", status_code=204)
def unmark_learned(topic_id: str, track: Track, db: DB, user_id: UserId, settings: AppSettings):
    progress.require_unlocked(progress.build_track_state(db, user_id, track, settings), topic_id)
    progress.unmark_learned(db, user_id, track.id, topic_id)

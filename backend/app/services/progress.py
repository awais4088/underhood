"""Per-concept mastery and per-language summaries, computed from stored attempts.

A learner with a personal learning path (services/paths.py) sees the track through it: `TrackState.layout`
is the path's view (one module per stage, only the path's topics) and every count, unlock and score is
computed over it. Without a path, `layout` is the track itself. Concepts keep their curriculum `ref`
(prompts use the real module) and carry their place in the layout as `unit`.
"""

from collections import defaultdict
from dataclasses import dataclass, field
from enum import StrEnum

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.content.registry import LanguageTrack, TopicRef
from app.content.schemas import PracticeFormat
from app.core.config import Settings
from app.core.errors import LockedError, NotFoundError, NotInPathError, TrackNotAddedError
from app.models import (
    AssessmentAttempt,
    AttemptStatus,
    ChallengeAttempt,
    InterviewSession,
    LearningPath,
    TopicProgress,
    User,
)
from app.services import enrollment, paths
from app.services.scoring import LanguageEvaluation, evaluate_language, recency_weighted


class MasteryStatus(StrEnum):
    not_started = "not_started"
    learned = "learned"
    assessment_passed = "assessment_passed"
    interview_attempted = "interview_attempted"
    interview_ready = "interview_ready"


@dataclass
class CategoryStats:
    attempts: int = 0
    latest: float | None = None
    best: float | None = None
    score: float | None = None  # recency-weighted, as used in the language evaluation


@dataclass
class ConceptMastery:
    ref: TopicRef
    unlocked: bool
    learned: bool
    assessment_passed: bool
    assessment: CategoryStats
    interview: CategoryStats
    coding: CategoryStats
    status: MasteryStatus
    needs_improvement: list[str] = field(default_factory=list)
    practice_format: PracticeFormat | None = None  # None: a conceptual topic, without practice
    unit: TopicRef | None = None  # its place in the learner's view (a path stage); None: same as ref

    def __post_init__(self) -> None:
        if self.unit is None:
            self.unit = self.ref


@dataclass
class ModuleState:
    module_id: str
    unlocked: bool
    complete: bool  # every topic's assessment passed


@dataclass
class TrackState:
    track: LanguageTrack
    concepts: list[ConceptMastery]
    modules: dict[str, ModuleState]
    evaluation: LanguageEvaluation
    recent_interviews: list[InterviewSession]
    layout: LanguageTrack | None = None  # what the learner sees: the path's view, or the track itself
    path: LearningPath | None = None  # the personal path shaping `layout`, if any
    enrolled: bool = True  # one of the learner's tracks (services/enrollment.py)
    personal: bool = False  # the learner gets personal paths (even if this one isn't built yet)

    def __post_init__(self) -> None:
        if self.layout is None:
            self.layout = self.track

    def concept(self, topic_id: str) -> ConceptMastery | None:
        return next((c for c in self.concepts if c.ref.topic.id == topic_id), None)

    @property
    def completed(self) -> list[ConceptMastery]:
        return [c for c in self.concepts if c.assessment_passed]

    @property
    def next_recommended(self) -> ConceptMastery | None:
        nxt = next((c for c in self.concepts if c.unlocked and not c.assessment_passed), None)
        if nxt:
            return nxt
        weak = [c for c in self.concepts if c.needs_improvement]
        return weak[0] if weak else None

    @property
    def progress_percent(self) -> float:
        return round(100 * len(self.completed) / len(self.concepts), 1) if self.concepts else 0.0

    @property
    def learning_status(self) -> str:
        if len(self.completed) == len(self.concepts):
            return "completed"
        if any(c.learned or c.assessment.attempts for c in self.concepts):
            return "in_progress"
        return "not_started"


def practice_category_label(track: LanguageTrack) -> str:
    """What the learner calls the coding category in this track (the API name stays "coding")."""
    return "coding" if track.is_language else "practice"


def compute_unlocks(
    track: LanguageTrack, passed: set[str], sequential: bool
) -> tuple[dict[str, ModuleState], dict[str, bool]]:
    """Which modules and topics are open.

    - A module unlocks when all its prerequisite modules are complete. By default a
      module's prerequisite is the previous module; `prerequisites: []` opens it from
      the start. The first module is always open.
    - Inside an unlocked module, topics open one by one: the first is open, and each
      next one opens when the previous topic's assessment is passed.
    - A passed topic is always unlocked.
    - With sequential unlocking turned off, everything is open.
    """
    modules: dict[str, ModuleState] = {}
    topics: dict[str, bool] = {}
    for module in track.curriculum.modules:
        complete = all(t.id in passed for t in module.topics)
        unlocked = not sequential or all(modules[p].complete for p in track.prerequisites(module.id))
        modules[module.id] = ModuleState(module_id=module.id, unlocked=unlocked, complete=complete)

        previous_passed = True
        for topic in module.topics:
            is_passed = topic.id in passed
            topics[topic.id] = not sequential or is_passed or (unlocked and previous_passed)
            previous_passed = is_passed
    return modules, topics


def require_unlocked(state: TrackState, topic_id: str) -> ConceptMastery:
    """The access rule for everything on a topic (lesson, "mark as read", quiz, practice): the
    topic must be unlocked. Callers check this before any AI call."""
    concept = require_topic(state, topic_id)
    if not concept.unlocked:
        blocker = unlock_blocker(state, concept)
        if blocker is None:
            raise LockedError("This topic is locked. Pass the quizzes of the topics before it to unlock it.")
        raise LockedError(f"Complete “{blocker.ref.topic.title}” first to unlock this topic.")
    return concept


def unlock_blocker(state: TrackState, concept: ConceptMastery) -> ConceptMastery | None:
    """The topic whose quiz to pass next so that a locked topic opens (None if it's open).

    Mirrors the frontend's findUnlockBlocker: in an open module, the earliest topic before it that
    isn't passed; in a locked module, the first unpassed topic of the first incomplete prerequisite
    module, following locked prerequisites back to an open one.
    """
    if concept.unlocked:
        return None
    module = concept.unit.module
    if state.modules[module.id].unlocked:
        topic_ids = [t.id for t in module.topics]
        earlier = [state.concept(tid) for tid in topic_ids[: topic_ids.index(concept.ref.topic.id)]]
        fallback = earlier[-1] if earlier else None
        return next((c for c in earlier if c and not c.assessment_passed), fallback)
    return _first_open_topic_to_pass(state, module.id, set())


def _first_open_topic_to_pass(state: TrackState, module_id: str, visited: set[str]) -> ConceptMastery | None:
    if module_id in visited:
        return None
    visited.add(module_id)
    if state.modules[module_id].unlocked:
        module = state.layout.get_module(module_id)
        concepts = (state.concept(t.id) for t in module.topics) if module else ()
        return next((c for c in concepts if c and not c.assessment_passed), None)
    for prerequisite in state.layout.prerequisites(module_id):
        if state.modules[prerequisite].complete:
            continue
        found = _first_open_topic_to_pass(state, prerequisite, visited)
        if found:
            return found
    return None


def require_interviewable(state: TrackState, topic_id: str) -> ConceptMastery:
    """The access rule for interviews: the topic's assessment must be passed."""
    concept = require_topic(state, topic_id)
    if not concept.assessment_passed:
        raise LockedError(f"Pass the '{concept.ref.topic.title}' quiz to unlock its interviews.")
    return concept


def require_topic(state: TrackState, topic_id: str) -> ConceptMastery:
    """Any endpoint on a topic of the track: the track must be one of the learner's (409
    `track_not_added`) and the topic in their view of it (404 `not_in_path` for a topic outside their
    learning path, 404 `not_found` for an unknown one)."""
    if not state.enrolled:
        raise TrackNotAddedError()
    concept = state.concept(topic_id)
    if concept is None:
        if state.path is not None and state.track.get_topic(topic_id) is not None:
            raise NotInPathError()
        raise NotFoundError("We couldn't find that topic. Pick one from the track's list.")
    return concept


def _category_stats(scores_newest_first: list[float], settings: Settings) -> CategoryStats:
    if not scores_newest_first:
        return CategoryStats()
    return CategoryStats(
        attempts=len(scores_newest_first),
        latest=scores_newest_first[0],
        best=max(scores_newest_first),
        score=recency_weighted(
            scores_newest_first, settings.scoring_recent_attempts, settings.scoring_recency_decay
        ),
    )


def build_track_state(db: Session, user_id: int, track: LanguageTrack, settings: Settings) -> TrackState:
    lang = track.id
    user = db.get(User, user_id)
    path = paths.active_path(db, user, track)
    layout = paths.layout(track, path) if path is not None else None
    if layout is None:  # no path (or none of its topics is left in the curriculum): the full track
        path, layout = None, track

    learned = set(
        db.scalars(
            select(TopicProgress.topic_id).where(
                TopicProgress.user_id == user_id, TopicProgress.language_id == lang
            )
        )
    )

    assessments: dict[str, list[float]] = defaultdict(list)
    passed: set[str] = set()
    for a in db.scalars(
        select(AssessmentAttempt)
        .where(
            AssessmentAttempt.user_id == user_id,
            AssessmentAttempt.language_id == lang,
            AssessmentAttempt.status == AttemptStatus.completed,
        )
        .order_by(AssessmentAttempt.completed_at.desc(), AssessmentAttempt.id.desc())
    ):
        if layout.get_topic(a.topic_id) is None:
            continue  # removed from the curriculum, or not in the learner's path
        assessments[a.topic_id].append(a.score)
        if a.passed:
            passed.add(a.topic_id)

    coding: dict[str, list[float]] = defaultdict(list)
    for c in db.scalars(
        select(ChallengeAttempt)
        .where(
            ChallengeAttempt.user_id == user_id,
            ChallengeAttempt.language_id == lang,
            ChallengeAttempt.status == AttemptStatus.completed,
        )
        .order_by(ChallengeAttempt.completed_at.desc(), ChallengeAttempt.id.desc())
    ):
        if layout.get_topic(c.topic_id) is None:
            continue
        coding[c.topic_id].append(c.score)

    # A multi-concept interview gives each concept its own score (evaluation.topic_scores).
    interviews: dict[str, list[float]] = defaultdict(list)
    completed_sessions = list(
        db.scalars(
            select(InterviewSession)
            .where(
                InterviewSession.user_id == user_id,
                InterviewSession.language_id == lang,
                InterviewSession.status == AttemptStatus.completed,
            )
            .order_by(InterviewSession.completed_at.desc(), InterviewSession.id.desc())
        )
    )
    for s in completed_sessions:
        for topic_id, score in topic_scores(s).items():
            if layout.get_topic(topic_id) is not None:
                interviews[topic_id].append(score)

    modules, topic_unlocked = compute_unlocks(layout, passed, settings.sequential_unlock)

    concepts: list[ConceptMastery] = []
    for unit in layout.topics:
        tid = unit.topic.id
        ref = track.get_topic(tid)
        is_passed = tid in passed
        unlocked = topic_unlocked[tid]

        a_stats = _category_stats(assessments.get(tid, []), settings)
        i_stats = _category_stats(interviews.get(tid, []), settings)
        c_stats = _category_stats(coding.get(tid, []), settings)

        if is_passed and i_stats.score is not None and i_stats.score >= settings.interview_ready_threshold:
            status = MasteryStatus.interview_ready
        elif is_passed and i_stats.attempts:
            status = MasteryStatus.interview_attempted
        elif is_passed:
            status = MasteryStatus.assessment_passed
        elif tid in learned:
            status = MasteryStatus.learned
        else:
            status = MasteryStatus.not_started

        weak = []
        if a_stats.attempts and not is_passed:
            weak.append("Assessment not passed yet")
        if i_stats.score is not None and i_stats.score < settings.weak_area_threshold:
            weak.append("Low interview score")
        if c_stats.score is not None and c_stats.score < settings.weak_area_threshold:
            weak.append(f"Low {practice_category_label(track)} score")

        concepts.append(
            ConceptMastery(
                ref=ref,
                unlocked=unlocked,
                learned=tid in learned,
                assessment_passed=is_passed,
                assessment=a_stats,
                interview=i_stats,
                coding=c_stats,
                status=status,
                needs_improvement=weak,
                practice_format=track.topic_practice_format(ref),
                unit=unit,
            )
        )

    w = settings.scoring_weights
    evaluation = evaluate_language(
        {"assessments": assessments, "interviews": interviews, "coding": coding},
        {"assessments": w.assessments, "interviews": w.interviews, "coding": w.coding},
        recent_attempts=settings.scoring_recent_attempts,
        decay=settings.scoring_recency_decay,
        min_concepts=settings.scoring_min_concepts_per_category,
        available={"coding": sum(1 for ref in layout.topics if ref.topic.hands_on)},
    )
    return TrackState(
        track=track,
        concepts=concepts,
        modules=modules,
        evaluation=evaluation,
        recent_interviews=completed_sessions[:5],
        layout=layout,
        path=path,
        enrolled=enrollment.is_enrolled(db, user, lang),
        personal=paths.personal(user),
    )


def topic_scores(session: InterviewSession) -> dict[str, float]:
    """Per-concept scores of a completed interview (see docs/SCORING.md, "Interviews").

    The evaluation stores one score per concept: the competency average for a
    single-concept interview, the evaluator's per-concept score otherwise.
    """
    if session.status != AttemptStatus.completed:
        return {}
    return {
        item["topic_id"]: float(item["score"])
        for item in (session.evaluation or {}).get("topic_scores", [])
        if item.get("topic_id") in session.topic_ids
    }


def mark_learned(db: Session, user_id: int, language_id: str, topic_id: str) -> None:
    """Record that the user read a topic's lesson. Idempotent."""
    exists = db.scalar(
        select(TopicProgress).where(
            TopicProgress.user_id == user_id,
            TopicProgress.language_id == language_id,
            TopicProgress.topic_id == topic_id,
        )
    )
    if not exists:
        db.add(TopicProgress(user_id=user_id, language_id=language_id, topic_id=topic_id))
        db.commit()


def unmark_learned(db: Session, user_id: int, language_id: str, topic_id: str) -> None:
    db.execute(
        delete(TopicProgress).where(
            TopicProgress.user_id == user_id,
            TopicProgress.language_id == language_id,
            TopicProgress.topic_id == topic_id,
        )
    )
    db.commit()

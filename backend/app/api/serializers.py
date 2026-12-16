"""Turns internal objects into API response models."""

from app.content.registry import LanguageTrack, TopicRef
from app.core.config import Settings
from app.core.learner import LearnerProfile
from app.models import (
    AssessmentAttempt,
    AttemptStatus,
    ChallengeAttempt,
    InterviewSession,
    LearningPath,
    User,
)
from app.schemas import api, auth
from app.services import paths
from app.services.assessments import public_questions
from app.services.challenges import PRIVATE_FIELDS, REVIEW_FIELD, challenge_format
from app.services.onboarding import Interpretation
from app.services.progress import CategoryStats, ConceptMastery, MasteryStatus, TrackState, topic_scores
from app.services.scoring import LanguageEvaluation, round_score

WEIGHT_DECIMALS = 3

SCORING_METHOD = (
    "Each concept's score in a category is a recency-weighted average of its latest completed attempts "
    "(newest counts most). A category's score is the average over the concepts evaluated in it. The overall "
    "score is the weighted average of the categories that have data; categories with no data are left out, "
    "not counted as 0 or 100."
)


def topic_link(ref: TopicRef | None) -> api.TopicLink | None:
    if ref is None:
        return None
    return api.TopicLink(topic_id=ref.topic.id, title=ref.topic.title, module_title=ref.module.title)


def _optional_score(value: float | None) -> float | None:
    return None if value is None else round_score(value)


def _category_stats_out(s: CategoryStats) -> api.CategoryStatsOut:
    return api.CategoryStatsOut(
        attempts=s.attempts,
        latest=_optional_score(s.latest),
        best=_optional_score(s.best),
        score=_optional_score(s.score),
    )


def concept(c: ConceptMastery) -> api.ConceptOut:
    """Module, index and links follow the learner's view (`unit`: a path stage, or the module)."""
    t = c.ref.topic
    return api.ConceptOut(
        topic_id=t.id,
        title=t.title,
        level=t.level.value,
        summary=t.summary,
        subtopics=t.subtopics,
        hands_on=t.hands_on,
        practice_format=c.practice_format.value if c.practice_format else None,
        module_id=c.unit.module.id,
        module_title=c.unit.module.title,
        index=c.unit.index,
        unlocked=c.unlocked,
        learned=c.learned,
        assessment_passed=c.assessment_passed,
        status=c.status.value,
        assessment=_category_stats_out(c.assessment),
        interview=_category_stats_out(c.interview),
        coding=_category_stats_out(c.coding),
        needs_improvement=c.needs_improvement,
    )


def evaluation(e: LanguageEvaluation) -> api.EvaluationOut:
    return api.EvaluationOut(
        overall=_optional_score(e.overall),
        provisional=e.provisional,
        reasons=e.reasons,
        method=SCORING_METHOD,
        categories=[
            api.CategoryScoreOut(
                category=c.category,
                weight=c.weight,
                effective_weight=round(c.effective_weight, WEIGHT_DECIMALS),
                score=_optional_score(c.score),
                contribution=round_score(c.contribution),
                concepts_evaluated=c.concepts_evaluated,
                attempts=c.attempts,
                topics_available=c.topics_available,
            )
            for c in e.categories
        ],
    )


def language_summary(state: TrackState, settings: Settings) -> api.LanguageSummaryOut:
    m = state.track.manifest
    nxt = state.next_recommended
    assessment_cat = next(c for c in state.evaluation.categories if c.category == "assessments")
    return api.LanguageSummaryOut(
        id=m.id,
        kind=m.kind,
        practice_format=state.track.practice_format.value,
        name=m.name,
        track_name=m.track_name,
        tagline=m.tagline,
        description=m.description,
        color=m.color,
        editor=api.EditorOut(**m.editor.model_dump()),
        module_count=len(state.layout.curriculum.modules),
        total_topics=len(state.concepts),
        learned_topics=sum(1 for c in state.concepts if c.learned),
        completed_topics=len(state.completed),
        progress_percent=state.progress_percent,
        learning_status=state.learning_status,
        current_module=nxt.unit.module.title if nxt else None,
        next_topic=topic_link(nxt.unit) if nxt else None,
        assessment_score=_optional_score(assessment_cat.score),
        pass_threshold=settings.assessment_pass_threshold,
        interview_ready_threshold=settings.interview_ready_threshold,
        evaluation=evaluation(state.evaluation),
        enrolled=state.enrolled,
        path=path_info(state),
    )


def path_info(state: TrackState) -> api.PathInfoOut | None:
    full = len(state.track.topics)
    if state.path is None and state.personal:
        return None  # a personal path, not built yet
    if state.path is None:
        return api.PathInfoOut(kind="full", rationale=None, topic_count=full, full_topic_count=full)
    return api.PathInfoOut(
        kind="personal",
        rationale=state.path.rationale,
        topic_count=len(state.concepts),
        full_topic_count=full,
    )


def path(track: LanguageTrack, row: LearningPath | None) -> api.PathOut:
    """A personal path, or (None) the full track."""
    full = len(track.topics)
    if row is None:
        return api.PathOut(
            kind="full", rationale=None, topic_count=full, full_topic_count=full, stages=[], created_at=None
        )
    stages = paths.path_stages(track, row)
    return api.PathOut(
        kind="personal",
        rationale=row.rationale,
        topic_count=sum(len(s.topic_ids) for s in stages),
        full_topic_count=full,
        stages=[api.PathStageOut(title=s.title, summary=s.summary, topic_ids=s.topic_ids) for s in stages],
        created_at=row.created_at,
    )


def language_detail(state: TrackState, settings: Settings) -> api.LanguageDetailOut:
    by_module: dict[str, list[ConceptMastery]] = {}
    for c in state.concepts:
        by_module.setdefault(c.unit.module.id, []).append(c)
    track = state.layout
    stages = state.path is not None
    modules = [
        api.ModuleOut(
            id=m.id,
            title=m.title,
            category=m.category.value,
            description=m.description,
            summary=m.description if stages else None,
            unlocked=state.modules[m.id].unlocked,
            prerequisites=[
                api.ModuleLink(id=p, title=track.get_module(p).title) for p in track.prerequisites(m.id)
            ],
            completed_topics=sum(1 for c in by_module[m.id] if c.assessment_passed),
            topics=[concept(c) for c in by_module[m.id]],
        )
        for m in track.curriculum.modules
    ]
    awaiting = [c for c in state.concepts if c.status == MasteryStatus.assessment_passed]
    weak = [c for c in state.concepts if c.needs_improvement]
    return api.LanguageDetailOut(
        **language_summary(state, settings).model_dump(),
        modules=modules,
        awaiting_interviews=[topic_link(c.unit) for c in awaiting],
        needs_improvement=[concept(c) for c in weak],
        recent_interviews=[interview_summary(s, state.track) for s in state.recent_interviews],
        readiness=api.ReadinessCounts(
            interview_ready=sum(1 for c in state.concepts if c.status == MasteryStatus.interview_ready),
            interview_attempted=sum(
                1 for c in state.concepts if c.status == MasteryStatus.interview_attempted
            ),
            awaiting_interview=len(awaiting),
            needs_improvement=len(weak),
        ),
    )


def interview_summary(s: InterviewSession, track: LanguageTrack) -> api.InterviewSummaryOut:
    return api.InterviewSummaryOut(
        id=s.id,
        language_id=s.language_id,
        topics=[topic_link(r) for r in (track.get_topic(t) for t in s.topic_ids) if r],
        status=s.status,
        score=s.score,
        topic_scores=[api.TopicScoreOut(topic_id=t, score=score) for t, score in topic_scores(s).items()],
        readiness=(s.evaluation or {}).get("readiness"),
        questions_asked=s.questions_asked,
        max_questions=s.max_questions,
        created_at=s.created_at,
        completed_at=s.completed_at,
    )


def interview(s: InterviewSession, track: LanguageTrack) -> api.InterviewOut:
    return api.InterviewOut(
        **interview_summary(s, track).model_dump(),
        turns=[
            api.InterviewTurnOut(role=t.role, content=t.content, created_at=t.created_at) for t in s.turns
        ],
        evaluation=s.evaluation,
    )


def assessment(a: AssessmentAttempt, settings: Settings) -> api.AssessmentOut:
    done = a.status == AttemptStatus.completed
    return api.AssessmentOut(
        id=a.id,
        language_id=a.language_id,
        topic_id=a.topic_id,
        status=a.status,
        questions=a.questions if done else public_questions(a),
        answers=a.answers,
        results=a.results,
        score=a.score,
        passed=a.passed,
        pass_threshold=settings.assessment_pass_threshold,
        created_at=a.created_at,
        completed_at=a.completed_at,
    )


def assessment_summary(a: AssessmentAttempt) -> api.AssessmentAttemptSummary:
    return api.AssessmentAttemptSummary(
        id=a.id, status=a.status, score=a.score, passed=a.passed, created_at=a.created_at
    )


def topic_detail(
    state: TrackState, c: ConceptMastery, equivalents: list[tuple[LanguageTrack, TopicRef]]
) -> api.TopicDetailOut:
    """Previous and next follow the learner's view (their path, or the curriculum)."""
    topics = state.layout.topics
    unit = c.unit
    return api.TopicDetailOut(
        language_id=state.track.id,
        track_name=state.track.manifest.track_name,
        concept=concept(c),
        module_category=c.ref.module.category.value,
        module_description=unit.module.description,
        equivalents=[topic_equivalent(track, other) for track, other in equivalents],
        previous_topic=topic_link(topics[unit.index - 1]) if unit.index > 0 else None,
        next_topic=topic_link(topics[unit.index + 1]) if unit.index + 1 < len(topics) else None,
    )


def topic_equivalent(track: LanguageTrack, ref: TopicRef) -> api.TopicEquivalentOut:
    return api.TopicEquivalentOut(
        language_id=track.id, language_name=track.manifest.name, topic_id=ref.topic.id, title=ref.topic.title
    )


def challenge(c: ChallengeAttempt) -> api.ChallengeOut:
    spec = {"format": challenge_format(c).value, **c.challenge}
    review = spec.pop(REVIEW_FIELD, None)
    if c.status != AttemptStatus.completed:
        spec.update(dict.fromkeys(PRIVATE_FIELDS, None))
    return api.ChallengeOut(
        id=c.id,
        language_id=c.language_id,
        topic_id=c.topic_id,
        status=c.status,
        challenge=spec,
        code=c.code,
        tests_passed=c.tests_passed,
        tests_total=c.tests_total,
        score=c.score,
        review=review,
        created_at=c.created_at,
        completed_at=c.completed_at,
    )


# ---------------------------------------------------------------- accounts and catalog


def user(record: User) -> auth.UserOut:
    profile = LearnerProfile.model_validate(record.profile) if record.profile else None
    return auth.UserOut(
        id=record.id,
        name=record.name,
        email=record.email,
        created_at=record.created_at,
        last_path=record.last_path,
        terms_version=record.terms_version,
        onboarded=profile is not None,
        profile=auth.ProfileOut(**profile.model_dump()) if profile else None,
        is_internal=record.is_internal,
    )


def interpretation(result: Interpretation) -> auth.InterpretationOut:
    draft = result.profile
    return auth.InterpretationOut(
        status=result.status,
        question=result.question,
        profile=auth.DraftProfileOut(**vars(draft)) if draft else None,
    )


def catalog_entry(track: LanguageTrack) -> auth.CatalogEntryOut:
    m = track.manifest
    return auth.CatalogEntryOut(
        id=m.id,
        kind=m.kind,
        name=m.name,
        track_name=m.track_name,
        tagline=m.tagline,
        color=m.color,
        module_count=len(track.curriculum.modules),
        topic_count=len(track.topics),
        hands_on_count=sum(1 for ref in track.topics if ref.topic.hands_on),
    )

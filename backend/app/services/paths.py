"""Personal learning paths: per track, the topics one learner needs, in stages (docs/LEARNING_PATHS.md).

- Who gets one: learners with a profile who aren't internal users. Everyone else sees the full track.
- Building: one AI call picks the topics from a compact listing of the curriculum. The pick is checked
  here (known ids, no duplicates, 3 to 7 stages, a size that fits the learner's band) and put in
  curriculum order. An unusable pick is asked for once more with a note saying what was wrong; if that
  fails too (or the AI isn't set up, or its reply is unusable), a deterministic pick is used, so the
  learner is never stuck. Topics the learner already started are always included.
- The track view (services/progress.py) turns the stages into modules: `layout` builds that view.
- A profile change deletes the paths of tracks the learner hasn't started, so they are rebuilt for the
  new profile; started tracks keep theirs.
"""

import logging
from dataclasses import dataclass

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai.client import (
    AIBadReplyError,
    AINotConfiguredError,
    AIReplyCutOffError,
    LLMClient,
    complete_json,
)
from app.ai.payloads import PathReply, parse_path
from app.ai.prompts import path_messages
from app.content.registry import LanguageTrack, TopicRef
from app.content.schemas import Curriculum, Level, Module
from app.core.errors import PathNotBuiltError
from app.core.learner import AIProfile, AudienceBand, LearnerProfile, audience_band
from app.models import LearningPath, User
from app.services.activity import started_language_ids, started_topic_ids

logger = logging.getLogger(__name__)

# How many topics a path may have, per audience band (clamped to the track's size).
SIZE_BOUNDS = {
    AudienceBand.beginner: (12, 45),
    AudienceBand.intermediate: (20, 70),
    AudienceBand.advanced: (15, 80),
}
MIN_STAGES, MAX_STAGES = 3, 7
MAX_UNKNOWN_SHARE = 0.1  # more unknown ids than this share of the pick makes it unusable
PATH_MAX_TOKENS = 8000  # stage titles, up to 80 ids and a rationale, plus a reasoning model's thinking
PATH_TEMPERATURE = 0.3
PATH_ATTEMPTS = 2  # the first pick, then once more with a correction note
FALLBACK_MODEL = "fallback"
STAGE_ID_PREFIX = "stage-"
FALLBACK_RATIONALE = (
    "These are the topics that fit your level and goal, in the order they build on each other. "
    "Work through them stage by stage."
)
# Levels a deterministic pick starts from, then the levels it adds if it needs more topics.
FALLBACK_LEVELS = {
    AudienceBand.beginner: ([Level.beginner], [Level.intermediate]),
    AudienceBand.intermediate: ([Level.beginner, Level.intermediate], [Level.advanced]),
    AudienceBand.advanced: ([Level.intermediate, Level.advanced], [Level.beginner]),
}


@dataclass
class Stage:
    title: str
    summary: str
    topic_ids: list[str]

    def as_json(self) -> dict:
        return {"title": self.title, "summary": self.summary, "topic_ids": self.topic_ids}


# ---------------------------------------------------------------- who gets a path, and reading it


def personal(user: User | None) -> bool:
    """Learners with a profile get personal paths; internal users and learners without one don't."""
    return user is not None and not user.is_internal and user.profile is not None


def get_row(db: Session, user_id: int, language_id: str) -> LearningPath | None:
    return db.scalar(
        select(LearningPath).where(LearningPath.user_id == user_id, LearningPath.language_id == language_id)
    )


def active_path(db: Session, user: User | None, track: LanguageTrack) -> LearningPath | None:
    """The path that shapes this learner's view of the track, if any."""
    return get_row(db, user.id, track.id) if personal(user) else None


def require_path(db: Session, user: User, track: LanguageTrack) -> LearningPath | None:
    """GET /path: the learner's path, None for the full track, or PathNotBuiltError."""
    if not personal(user):
        return None
    row = get_row(db, user.id, track.id)
    if row is None:
        raise PathNotBuiltError()
    return row


def path_stages(track: LanguageTrack, row: LearningPath) -> list[Stage]:
    """The stored stages, without topics that have since left the curriculum (or repeat), and without
    stages left empty."""
    seen: set[str] = set()
    stages = []
    for raw in row.stages:
        ids = [t for t in raw.get("topic_ids", []) if track.get_topic(t) and t not in seen]
        seen.update(ids)
        if ids:
            stages.append(
                Stage(title=raw.get("title") or "", summary=raw.get("summary") or "", topic_ids=ids)
            )
    return stages


def layout(track: LanguageTrack, row: LearningPath) -> LanguageTrack | None:
    """The track as this learner sees it: one module per stage (`stage-1`, ...) holding only the path's
    topics. Unlocking follows this order (the default chain: each stage after the previous one)."""
    modules = []
    for stage in path_stages(track, row):
        refs = [track.get_topic(t) for t in stage.topic_ids]
        first = refs[0].module
        modules.append(
            Module(
                id=f"{STAGE_ID_PREFIX}{len(modules) + 1}",
                title=stage.title or first.title,
                category=first.category,
                description=stage.summary,
                topics=[r.topic for r in refs],
            )
        )
    if not modules:
        return None
    return LanguageTrack(
        manifest=track.manifest, curriculum=Curriculum(modules=modules), directory=track.directory
    )


# ---------------------------------------------------------------- building


def size_bounds(band: AudienceBand, full_count: int) -> tuple[int, int]:
    low, high = SIZE_BOUNDS[band]
    return min(low, full_count), min(high, full_count)


def stage_bounds(size: tuple[int, int]) -> tuple[int, int]:
    return min(MIN_STAGES, size[0]), MAX_STAGES


def build_path(db: Session, llm: LLMClient, user: User, track: LanguageTrack) -> LearningPath | None:
    """The learner's path for the track, built with one AI call if missing (idempotent). None: the
    learner sees the full track (internal user or no profile)."""
    if not personal(user):
        return None
    existing = get_row(db, user.id, track.id)
    if existing is not None:
        return existing

    learner = LearnerProfile.model_validate(user.profile).for_ai()
    band = audience_band(learner)
    size = size_bounds(band, len(track.topics))
    required = _ordered(track, started_topic_ids(db, user.id, track.id))
    forced = list(required)
    if band == AudienceBand.beginner:
        forced.append(track.topics[0].topic.id)  # true foundations: the track's very first topic

    stages, rationale, model = _ai_pick(llm, track, learner, size, required, forced)
    if stages is None:
        stages, rationale, model = (
            _fallback_pick(track, band, size, forced),
            FALLBACK_RATIONALE,
            FALLBACK_MODEL,
        )

    row = LearningPath(
        user_id=user.id,
        language_id=track.id,
        stages=[s.as_json() for s in stages],
        rationale=rationale,
        profile=learner.model_dump(mode="json"),
        model=model,
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:  # a concurrent request built it first: everyone gets that one
        db.rollback()
        winner = get_row(db, user.id, track.id)
        if winner is None:
            raise
        return winner
    return row


def _ai_pick(
    llm: LLMClient,
    track: LanguageTrack,
    learner: AIProfile,
    size: tuple[int, int],
    required: list[str],
    forced: list[str],
) -> tuple[list[Stage] | None, str, str]:
    stages_range = stage_bounds(size)
    correction = None
    for attempt in range(PATH_ATTEMPTS):
        messages = path_messages(
            track, learner, size=size, stages=stages_range, required=required, correction=correction
        )
        try:
            reply = parse_path(
                complete_json(llm, messages, temperature=PATH_TEMPERATURE, max_tokens=PATH_MAX_TOKENS)
            )
        except AINotConfiguredError:
            logger.info("No AI configured: %s path for user built deterministically", track.id)
            return None, "", ""
        except (AIBadReplyError, AIReplyCutOffError) as exc:
            logger.warning("Learning path reply %d for %s was unusable: %s", attempt + 1, track.id, exc)
            correction = "Return only the JSON object in the requested shape, and keep it brief."
            continue
        stages, problems = check_pick(track, reply, size, stages_range, forced)
        if not problems:
            return stages, reply.rationale.strip() or FALLBACK_RATIONALE, llm.model
        logger.warning("Learning path pick %d for %s rejected: %s", attempt + 1, track.id, " ".join(problems))
        correction = " ".join(problems)
    return None, "", ""


def check_pick(
    track: LanguageTrack,
    reply: PathReply,
    size: tuple[int, int],
    stages_range: tuple[int, int],
    forced: list[str],
) -> tuple[list[Stage], list[str]]:
    """The AI's pick in curriculum order, and what is wrong with it (empty when usable).

    Unknown ids and repeats are dropped (too many unknown ids make the pick unusable). Topics are sorted by
    their position in the curriculum; each stage starts at its earliest topic, so stages follow that
    order too and a topic never comes before one it builds on. `forced` topics are added afterwards."""
    seen: set[str] = set()
    unknown: list[str] = []
    stage_of: dict[str, int] = {}
    for number, stage in enumerate(reply.stages):
        for topic_id in (t.strip() for t in stage.topic_ids):
            if track.get_topic(topic_id) is None:
                unknown.append(topic_id)
            elif topic_id not in seen:
                seen.add(topic_id)
                stage_of[topic_id] = number
    picked = len(seen)

    problems = []
    if unknown and len(unknown) > MAX_UNKNOWN_SHARE * max(picked, 1):
        problems.append(
            f"These ids are not in the curriculum: {', '.join(unknown[:10])}. Use only ids from the listing."
        )
    if not size[0] <= picked <= size[1]:
        problems.append(f"You picked {picked} topics; pick between {size[0]} and {size[1]}.")

    stages = _ordered_stages(track, reply, stage_of, forced)
    if not stages_range[0] <= len(stages) <= stages_range[1]:
        problems.append(
            f"Your pick made {len(stages)} stages once in curriculum order; use {stages_range[0]} to "
            f"{stages_range[1]} stages, each a block of neighbouring topics."
        )
    return stages, problems


def _ordered_stages(
    track: LanguageTrack, reply: PathReply, stage_of: dict[str, int], forced: list[str]
) -> list[Stage]:
    index = {tid: track.get_topic(tid).index for tid in stage_of}
    starts: dict[int, int] = {}  # AI stage number -> its earliest topic's position
    for tid, number in stage_of.items():
        starts[number] = min(starts.get(number, index[tid]), index[tid])
    order = sorted(starts, key=lambda n: (starts[n], n))
    if not order:
        return []
    chosen = set(stage_of) | {t for t in forced if track.get_topic(t)}
    buckets: dict[int, list[str]] = {n: [] for n in order}
    for tid in _ordered(track, chosen):
        position = track.get_topic(tid).index
        owner = next((n for n in reversed(order) if starts[n] <= position), order[0])
        buckets[owner].append(tid)
    return [
        Stage(
            title=reply.stages[n].title.strip() or track.get_topic(buckets[n][0]).module.title,
            summary=reply.stages[n].summary.strip(),
            topic_ids=buckets[n],
        )
        for n in order
        if buckets[n]
    ]


def _ordered(track: LanguageTrack, topic_ids) -> list[str]:
    """Known topic ids in curriculum order."""
    refs = [r for r in (track.get_topic(t) for t in set(topic_ids)) if r is not None]
    return [r.topic.id for r in sorted(refs, key=lambda r: r.index)]


# ---------------------------------------------------------------- the deterministic pick


def _spread(refs: list[TopicRef], count: int) -> list[TopicRef]:
    """`count` topics spread evenly over `refs` (all of them if there are fewer)."""
    if count >= len(refs):
        return list(refs)
    if count <= 0:
        return []
    step = len(refs) / count
    return [refs[int(i * step)] for i in range(count)]


def _fallback_pick(
    track: LanguageTrack, band: AudienceBand, size: tuple[int, int], forced: list[str]
) -> list[Stage]:
    """A sensible path without the AI: topics at the band's levels spread over the whole track (topics at
    other levels only if that is too few), plus the topics the learner started; stages by module."""
    target = (size[0] + size[1]) // 2
    first_levels, extra_levels = FALLBACK_LEVELS[band]
    primary = [r for r in track.topics if r.topic.level in first_levels]
    picked = _spread(primary, target)
    if len(picked) < size[0]:  # other levels only to reach the minimum size
        extra = [r for r in track.topics if r.topic.level in extra_levels]
        picked += _spread(extra, size[0] - len(picked))
    ids = _ordered(track, {r.topic.id for r in picked} | set(forced))
    return _stages_by_module(track, ids)


def _stages_by_module(track: LanguageTrack, ids: list[str]) -> list[Stage]:
    groups: list[tuple[Module, list[str]]] = []
    for tid in ids:
        module = track.get_topic(tid).module
        if groups and groups[-1][0].id == module.id:
            groups[-1][1].append(tid)
        else:
            groups.append((module, [tid]))
    chunks = _chunk([[g] for g in groups], MAX_STAGES)
    stages = [_stage_from_groups(chunk) for chunk in chunks]
    while len(stages) < min(MIN_STAGES, len(ids)):  # too few modules: split the biggest stage
        biggest = max(range(len(stages)), key=lambda i: len(stages[i].topic_ids))
        stage = stages[biggest]
        half = len(stage.topic_ids) // 2
        stages[biggest : biggest + 1] = [
            Stage(title=stage.title, summary=stage.summary, topic_ids=stage.topic_ids[:half]),
            Stage(title=f"{stage.title} (part 2)", summary=stage.summary, topic_ids=stage.topic_ids[half:]),
        ]
    return stages


def _chunk(items: list[list], count: int) -> list[list]:
    """At most `count` contiguous chunks of nearly equal length."""
    if len(items) <= count:
        return items
    size, extra = divmod(len(items), count)
    chunks, start = [], 0
    for i in range(count):
        end = start + size + (1 if i < extra else 0)
        chunks.append([g for item in items[start:end] for g in item])
        start = end
    return chunks


def _stage_from_groups(groups: list[tuple[Module, list[str]]]) -> Stage:
    titles = [module.title for module, _ in groups]
    title = (
        titles[0]
        if len(titles) == 1
        else f"{titles[0]} and {titles[1]}"
        if len(titles) == 2
        else (f"{titles[0]} and more")
    )
    return Stage(
        title=title,
        summary="Topics from " + ", ".join(titles) + ".",
        topic_ids=[tid for _, ids in groups for tid in ids],
    )


# ---------------------------------------------------------------- profile changes


def delete_unstarted_paths(db: Session, user_id: int) -> None:
    """After a profile change: paths of tracks without progress or attempts go (they are rebuilt for the
    new profile); started tracks keep theirs. The caller commits."""
    started = started_language_ids(db, user_id)
    db.execute(
        delete(LearningPath).where(
            LearningPath.user_id == user_id, LearningPath.language_id.not_in(started or {""})
        )
    )

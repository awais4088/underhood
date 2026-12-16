"""Chat onboarding: the learner describes themselves in their own words and the AI turns that into a
draft profile, asking a short follow-up when something that matters is unclear (docs/LEARNING_PATHS.md).
Nothing is saved here: the learner confirms the draft and the frontend saves it with PUT /me/profile.
"""

import logging
from dataclasses import dataclass, field

from app.ai.client import LLMClient, complete_json
from app.ai.payloads import InterpretationReply, parse_interpretation
from app.ai.prompts import EXPERIENCE_DESCRIPTIONS, GOAL_DESCRIPTIONS, onboarding_messages
from app.content.registry import ContentRegistry
from app.core.learner import (
    FOCUS_DESCRIPTIONS,
    MAX_ABOUT_CHARS,
    Experience,
    Focus,
    Goal,
    closest_experience,
    closest_focus,
    closest_goal,
)

logger = logging.getLogger(__name__)

MAX_USER_MESSAGES = 4  # the first description plus at most MAX_FOLLOW_UPS answers
MAX_FOLLOW_UPS = MAX_USER_MESSAGES - 1
INTERPRET_MAX_TOKENS = 3000  # a short JSON reply, with room for a reasoning model's thinking
INTERPRET_TEMPERATURE = 0.2
MAX_SUBJECT_WORDS = 4  # longer "subjects" are sentences, not the name of a language or tool
MAX_SUBJECT_CHARS = 40
USER, ASSISTANT = "user", "assistant"


@dataclass
class DraftProfile:
    experience: Experience
    goal: Goal
    focus: Focus
    summary: str
    about: str
    tracks: list[str]
    requested_unavailable: list[str] = field(default_factory=list)


@dataclass
class Interpretation:
    status: str  # "ready" | "needs_more"
    question: str | None = None
    profile: DraftProfile | None = None


def interpret(llm: LLMClient, registry: ContentRegistry, messages: list[dict[str, str]]) -> Interpretation:
    """`messages` is the chat so far ({"role": "user" | "assistant", "content"}), already validated
    (schemas.auth.OnboardingIn). After MAX_FOLLOW_UPS follow-ups the reply is always a profile."""
    user_messages = [m["content"].strip() for m in messages if m["role"] == USER]
    follow_ups_left = max(0, MAX_USER_MESSAGES - len(user_messages))
    conversation = [
        {"role": "learner" if m["role"] == USER else "assistant", "text": m["content"].strip()}
        for m in messages
    ]
    data = complete_json(
        llm,
        onboarding_messages(conversation, registry.languages, follow_ups_left=follow_ups_left),
        temperature=INTERPRET_TEMPERATURE,
        max_tokens=INTERPRET_MAX_TOKENS,
    )
    reply = parse_interpretation(data)
    if reply.asks and follow_ups_left > 0:
        return Interpretation(status="needs_more", question=reply.question)
    return Interpretation(status="ready", profile=_draft(reply, registry, user_messages))


def _draft(reply: InterpretationReply, registry: ContentRegistry, user_messages: list[str]) -> DraftProfile:
    experience = closest_experience(reply.experience)
    goal = closest_goal(reply.goal)
    focus = closest_focus(reply.focus)
    tracks, unavailable = _tracks(reply, registry)
    return DraftProfile(
        experience=experience,
        goal=goal,
        focus=focus,
        summary=reply.summary or _default_summary(experience, goal, focus),
        about=about_text(user_messages),
        tracks=tracks,
        requested_unavailable=unavailable,
    )


def about_text(user_messages: list[str]) -> str:
    """The learner's messages joined, cut at a word to the profile's `about` limit."""
    about = "\n".join(m for m in user_messages if m)
    if len(about) <= MAX_ABOUT_CHARS:
        return about
    cut = about[:MAX_ABOUT_CHARS]
    return cut[: cut.rfind(" ")].rstrip() if " " in cut else cut


def _default_summary(experience: Experience, goal: Goal, focus: Focus) -> str:
    who = f"{EXPERIENCE_DESCRIPTIONS[experience]} {GOAL_DESCRIPTIONS[goal]}"
    return f"You're {who}, {FOCUS_DESCRIPTIONS[focus]}."


def _tracks(reply: InterpretationReply, registry: ContentRegistry) -> tuple[list[str], list[str]]:
    """Track ids checked against the registry (by id or name). An unknown value that looks like the name
    of a subject moves to requested_unavailable; anything else is dropped. At least one track."""
    lookup: dict[str, str] = {}
    for track in registry.languages:
        for name in (track.id, track.manifest.name, track.manifest.track_name):
            lookup[name.strip().lower()] = track.id
    tracks: list[str] = []
    unavailable: list[str] = []

    def add_unavailable(subject: str) -> None:
        if subject.lower() not in {u.lower() for u in unavailable}:
            unavailable.append(subject)

    for value in [*reply.tracks, *reply.requested_unavailable]:
        text = value.strip()
        known = lookup.get(text.lower())
        if known:
            if known not in tracks:
                tracks.append(known)
        elif _looks_like_subject(text):
            add_unavailable(text)
        else:
            logger.info("Onboarding: dropped a track value that isn't a subject: %r", text[:80])
    if not tracks:
        tracks = [_default_track(registry)]
    return tracks, unavailable


def _looks_like_subject(text: str) -> bool:
    return (
        0 < len(text) <= MAX_SUBJECT_CHARS
        and len(text.split()) <= MAX_SUBJECT_WORDS
        and any(c.isalpha() for c in text)
        and not any(c in text for c in "{}<>[]\n")
    )


def _default_track(registry: ContentRegistry) -> str:
    """When the AI named no available track: the first programming language track (else the first)."""
    languages = [t for t in registry.languages if t.is_language]
    return (languages or registry.languages)[0].id

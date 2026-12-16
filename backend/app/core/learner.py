"""The learner profile from onboarding, and the audience band lessons are cached by.

Ids are stable (they are stored and sent by the frontend); the frontend owns the labels. The AI only
ever sees `AIProfile`: goal, experience, focus and notes (the learner's own words: `about` from the chat
onboarding, or the older `notes`). Where the learner heard about Underhood is never sent to the AI, and
neither is the AI-written `summary` (it is shown back to the learner only).
"""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel

MAX_PROFILE_NOTES_CHARS = 300
MAX_HEARD_FROM_OTHER_CHARS = 80
MIN_ABOUT_CHARS, MAX_ABOUT_CHARS = 20, 600  # the learner's own words (chat onboarding)
MAX_SUMMARY_CHARS = 300  # the one sentence the AI wrote about the learner


class Goal(StrEnum):
    interview_prep = "interview_prep"
    learn_fundamentals = "learn_fundamentals"
    upskill_at_work = "upskill_at_work"
    career_switch = "career_switch"
    curiosity = "curiosity"


class Experience(StrEnum):
    student = "student"
    fresher = "fresher"  # 0-1 years
    junior = "junior"  # 1-3 years
    mid = "mid"  # 3-5 years
    senior = "senior"  # 5+ years


class Focus(StrEnum):
    frontend = "frontend"
    backend = "backend"
    fullstack = "fullstack"
    devops = "devops"
    data = "data"
    mobile = "mobile"
    not_sure = "not_sure"


# How prompts describe each focus. Kept next to the enum: a focus id can equal a track id (devops), and
# only this file may name those ids (tests/test_content.py).
FOCUS_DESCRIPTIONS = {
    Focus.frontend: "aiming at frontend roles",
    Focus.backend: "aiming at backend roles",
    Focus.fullstack: "aiming at full-stack roles",
    Focus.devops: "aiming at DevOps roles",
    Focus.data: "aiming at data roles",
    Focus.mobile: "aiming at mobile roles",
    Focus.not_sure: "not yet sure which area to focus on",
}


class HeardFrom(StrEnum):
    search = "search"
    friend_or_colleague = "friend_or_colleague"
    social_media = "social_media"
    youtube = "youtube"
    community = "community"
    other = "other"


class AudienceBand(StrEnum):
    """Who a shared AI lesson is written for."""

    beginner = "beginner"  # student, fresher
    intermediate = "intermediate"  # junior, or no profile
    advanced = "advanced"  # mid, senior
    complete = "complete"  # internal users: the full, in-depth edition (never chosen from a profile)


class AIProfile(BaseModel):
    """The part of the profile the AI may see. Snapshotted on every attempt when it starts."""

    goal: Goal
    experience: Experience
    focus: Focus
    notes: str | None = None


class LearnerProfile(AIProfile):
    """The full profile, stored as JSON on the user. `about` replaces `notes` (older profiles keep theirs);
    `heard_from` is optional since the chat onboarding."""

    about: str | None = None
    summary: str | None = None
    heard_from: HeardFrom | None = None
    heard_from_other: str | None = None
    completed_at: datetime

    def for_ai(self) -> AIProfile:
        """`about` (or the older `notes`) reaches the AI as the learner's notes."""
        return AIProfile(
            goal=self.goal, experience=self.experience, focus=self.focus, notes=self.about or self.notes
        )


BANDS = {
    Experience.student: AudienceBand.beginner,
    Experience.fresher: AudienceBand.beginner,
    Experience.junior: AudienceBand.intermediate,
    Experience.mid: AudienceBand.advanced,
    Experience.senior: AudienceBand.advanced,
}


def audience_band(profile: AIProfile | None) -> AudienceBand:
    return BANDS[profile.experience] if profile else AudienceBand.intermediate


# ---------------------------------------------------------------- reading the AI's guesses
# The chat onboarding asks the AI for these ids. A value it invents ("beginner", "full-stack") is mapped
# to the closest id; anything else becomes the default, so a reply is never rejected for it.

DEFAULT_EXPERIENCE = Experience.junior  # the app's neutral audience (as with no profile)
DEFAULT_GOAL = Goal.learn_fundamentals
DEFAULT_FOCUS = Focus.not_sure

_EXPERIENCE_SYNONYMS = {
    "school": Experience.student,
    "college": Experience.student,
    "university": Experience.student,
    "studying": Experience.student,
    "intern": Experience.fresher,
    "internship": Experience.fresher,
    "graduate": Experience.fresher,
    "beginner": Experience.fresher,
    "entry": Experience.fresher,
    "new": Experience.fresher,
    "none": Experience.fresher,
    "intermediate": Experience.junior,
    "mid": Experience.mid,
    "middle": Experience.mid,
    "experienced": Experience.senior,
    "advanced": Experience.senior,
    "expert": Experience.senior,
    "lead": Experience.senior,
    "staff": Experience.senior,
    "principal": Experience.senior,
}
_GOAL_SYNONYMS = {
    "interview": Goal.interview_prep,
    "job": Goal.interview_prep,
    "internship": Goal.interview_prep,
    "fundamental": Goal.learn_fundamentals,
    "basics": Goal.learn_fundamentals,
    "learn": Goal.learn_fundamentals,
    "upskill": Goal.upskill_at_work,
    "work": Goal.upskill_at_work,
    "switch": Goal.career_switch,
    "change": Goal.career_switch,
    "curious": Goal.curiosity,
    "fun": Goal.curiosity,
    "hobby": Goal.curiosity,
}
_FOCUS_SYNONYMS = {
    "full": Focus.fullstack,
    "front": Focus.frontend,
    "web": Focus.frontend,
    "ui": Focus.frontend,
    "back": Focus.backend,
    "server": Focus.backend,
    "api": Focus.backend,
    "ops": Focus.devops,
    "cloud": Focus.devops,
    "sre": Focus.devops,
    "infra": Focus.devops,
    "data": Focus.data,
    "ml": Focus.data,
    "analytics": Focus.data,
    "mobile": Focus.mobile,
    "android": Focus.mobile,
    "ios": Focus.mobile,
}


def _closest[E: StrEnum](enum: type[E], synonyms: dict[str, E], value: object, default: E) -> E:
    text = str(value or "").strip().lower().replace("-", "_").replace(" ", "_")
    try:
        return enum(text)
    except ValueError:
        pass
    words = text.replace("_", " ").split()
    values = {choice.value: choice for choice in enum}
    return next((values.get(w) or synonyms[w] for w in words if w in values or w in synonyms), None) or next(
        (choice for key, choice in synonyms.items() if key in text), default
    )


def closest_experience(value: object) -> Experience:
    return _closest(Experience, _EXPERIENCE_SYNONYMS, value, DEFAULT_EXPERIENCE)


def closest_goal(value: object) -> Goal:
    return _closest(Goal, _GOAL_SYNONYMS, value, DEFAULT_GOAL)


def closest_focus(value: object) -> Focus:
    return _closest(Focus, _FOCUS_SYNONYMS, value, DEFAULT_FOCUS)

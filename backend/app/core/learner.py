"""The learner profile from onboarding, and the audience band lessons are cached by.

Ids are stable (they are stored and sent by the frontend); the frontend owns the labels. The AI only
ever sees `AIProfile`: goal, experience, focus and notes. Where the learner heard about Underhood is
never sent to the AI.
"""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel

MAX_PROFILE_NOTES_CHARS = 300
MAX_HEARD_FROM_OTHER_CHARS = 80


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


class AIProfile(BaseModel):
    """The part of the profile the AI may see. Snapshotted on every attempt when it starts."""

    goal: Goal
    experience: Experience
    focus: Focus
    notes: str | None = None


class LearnerProfile(AIProfile):
    """The full profile, stored as JSON on the user."""

    heard_from: HeardFrom
    heard_from_other: str | None = None
    completed_at: datetime

    def for_ai(self) -> AIProfile:
        return AIProfile(goal=self.goal, experience=self.experience, focus=self.focus, notes=self.notes)


BANDS = {
    Experience.student: AudienceBand.beginner,
    Experience.fresher: AudienceBand.beginner,
    Experience.junior: AudienceBand.intermediate,
    Experience.mid: AudienceBand.advanced,
    Experience.senior: AudienceBand.advanced,
}


def audience_band(profile: AIProfile | None) -> AudienceBand:
    return BANDS[profile.experience] if profile else AudienceBand.intermediate

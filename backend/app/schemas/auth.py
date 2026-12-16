"""Request and response models for accounts, the learner profile and the public catalog (docs/AUTH.md).

Validators raise ValueError with a sentence written for the learner; the 422 handler shows it as is.
"""

import re
from datetime import datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.core.learner import (
    MAX_ABOUT_CHARS,
    MAX_HEARD_FROM_OTHER_CHARS,
    MAX_PROFILE_NOTES_CHARS,
    MAX_SUMMARY_CHARS,
    MIN_ABOUT_CHARS,
    Experience,
    Focus,
    Goal,
    HeardFrom,
)

MIN_PASSWORD_CHARS, MAX_PASSWORD_CHARS = 8, 128
MAX_NAME_CHARS = 60
MAX_EMAIL_CHARS = 254
MAX_LOGIN_PASSWORD_CHARS = 1024  # a longer one can't be right; don't spend Argon2 time on it
MAX_LAST_PATH_CHARS = 300
# Pages that never make sense to return to after signing in.
NOT_RETURNABLE_PATHS = frozenset({"/", "/login", "/signup", "/onboarding", "/terms", "/privacy"})
# Chat onboarding (docs/LEARNING_PATHS.md)
MAX_ONBOARDING_USER_MESSAGES = 4  # the description and at most 3 answers to follow-up questions
MAX_ONBOARDING_MESSAGES = 2 * MAX_ONBOARDING_USER_MESSAGES
MAX_ONBOARDING_MESSAGE_CHARS = MAX_ABOUT_CHARS
MAX_TRACKS_PER_PROFILE = 20
MAX_REQUESTED_SUBJECTS = 5
MAX_REQUESTED_SUBJECT_CHARS = 60
SHORT_DESCRIPTION_MESSAGE = f"Tell us a little more about yourself (at least {MIN_ABOUT_CHARS} characters)."
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
UNSAFE_PATH_CHARS = re.compile(r"[\\\s\x00-\x1f\x7f]")


def normalize_email(value: str) -> str:
    return value.strip().lower()


def _email(value: str) -> str:
    email = normalize_email(value)
    if len(email) > MAX_EMAIL_CHARS or not EMAIL_PATTERN.match(email):
        raise ValueError("That email doesn't look right. Check it and try again.")
    return email


def _choice[E: StrEnum](enum: type[E], value: object, message: str) -> E:
    try:
        return enum(value)
    except ValueError:
        raise ValueError(message) from None


def _optional_text(value: str | None, limit: int, message: str) -> str | None:
    text = (value or "").strip()
    if len(text) > limit:
        raise ValueError(message)
    return text or None


# ---------------------------------------------------------------- requests


class SignupIn(BaseModel):
    name: str
    email: str
    password: str
    accept_terms: bool = Field(default=False, validate_default=True)  # must be true

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Enter your name.")
        if len(name) > MAX_NAME_CHARS:
            raise ValueError(f"Keep your name to {MAX_NAME_CHARS} characters or fewer.")
        return name

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return _email(value)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value) < MIN_PASSWORD_CHARS:
            raise ValueError(f"Use a password with at least {MIN_PASSWORD_CHARS} characters.")
        if len(value) > MAX_PASSWORD_CHARS:
            raise ValueError(f"Use a password with {MAX_PASSWORD_CHARS} characters or fewer.")
        return value

    @field_validator("accept_terms")
    @classmethod
    def check_terms(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError("Please accept the Terms and Privacy Policy to create an account.")
        return value


class LoginIn(BaseModel):
    """Any email and password are accepted here: a wrong one is a 401, never a hint."""

    email: str
    password: str

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return normalize_email(value)[:MAX_EMAIL_CHARS]

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if len(value) > MAX_LOGIN_PASSWORD_CHARS:
            raise ValueError(f"Use a password with {MAX_PASSWORD_CHARS} characters or fewer.")
        return value


class PasswordIn(BaseModel):
    """Re-authentication for sensitive actions (deleting the account)."""

    password: str

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Enter your password.")
        if len(value) > MAX_LOGIN_PASSWORD_CHARS:
            raise ValueError(f"Use a password with {MAX_PASSWORD_CHARS} characters or fewer.")
        return value


class LastPathIn(BaseModel):
    path: str

    @field_validator("path")
    @classmethod
    def check_path(cls, value: str) -> str:
        page = re.split(r"[?#]", value, maxsplit=1)[0].rstrip("/") or "/"
        if (
            not value.startswith("/")
            or value.startswith("//")  # a protocol-relative URL leads off the site
            or len(value) > MAX_LAST_PATH_CHARS
            or UNSAFE_PATH_CHARS.search(value)
            or page in NOT_RETURNABLE_PATHS
        ):
            raise ValueError("That page can't be saved as your last page.")
        return value


class ProfileIn(BaseModel):
    goal: Goal
    experience: Experience
    focus: Focus
    heard_from: HeardFrom | None = None
    heard_from_other: str | None = None
    notes: str | None = None
    about: str | None = None  # the learner's own words (chat onboarding)
    summary: str | None = None  # the sentence the AI wrote about them (from /onboarding/interpret)
    tracks: list[str] | None = None  # track ids to add (checked against the tracks in the service)
    requested_unavailable: list[str] | None = None  # subjects asked for that we don't offer

    @field_validator("goal", mode="before")
    @classmethod
    def check_goal(cls, value: object) -> Goal:
        return _choice(Goal, value, "Pick your main goal from the list.")

    @field_validator("experience", mode="before")
    @classmethod
    def check_experience(cls, value: object) -> Experience:
        return _choice(Experience, value, "Pick your experience level from the list.")

    @field_validator("focus", mode="before")
    @classmethod
    def check_focus(cls, value: object) -> Focus:
        return _choice(Focus, value, "Pick the area you want to focus on from the list.")

    @field_validator("heard_from", mode="before")
    @classmethod
    def check_heard_from(cls, value: object) -> HeardFrom | None:
        if value is None or value == "":
            return None
        return _choice(HeardFrom, value, "Pick where you heard about Underhood from the list.")

    @field_validator("about")
    @classmethod
    def check_about(cls, value: str | None) -> str | None:
        about = _optional_text(value, MAX_ABOUT_CHARS, f"Keep it to {MAX_ABOUT_CHARS} characters or fewer.")
        if about is not None and len(about) < MIN_ABOUT_CHARS:
            raise ValueError(SHORT_DESCRIPTION_MESSAGE)
        return about

    @field_validator("summary")
    @classmethod
    def check_summary(cls, value: str | None) -> str | None:
        return _optional_text(value, MAX_SUMMARY_CHARS, "That summary is too long.")

    @field_validator("tracks")
    @classmethod
    def check_tracks(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        if len(value) > MAX_TRACKS_PER_PROFILE:
            raise ValueError("Pick tracks from the list.")
        return list(dict.fromkeys(t.strip() for t in value if t.strip()))

    @field_validator("requested_unavailable")
    @classmethod
    def check_requested(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        subjects = [s.strip() for s in value if s.strip()]
        if len(subjects) > MAX_REQUESTED_SUBJECTS or any(
            len(s) > MAX_REQUESTED_SUBJECT_CHARS for s in subjects
        ):
            raise ValueError("That list of subjects is too long.")
        return subjects

    @field_validator("heard_from_other")
    @classmethod
    def check_heard_from_other(cls, value: str | None) -> str | None:
        return _optional_text(
            value,
            MAX_HEARD_FROM_OTHER_CHARS,
            f"Keep where you heard about us to {MAX_HEARD_FROM_OTHER_CHARS} characters or fewer.",
        )

    @field_validator("notes")
    @classmethod
    def check_notes(cls, value: str | None) -> str | None:
        return _optional_text(
            value,
            MAX_PROFILE_NOTES_CHARS,
            f"Keep your note to {MAX_PROFILE_NOTES_CHARS} characters or fewer.",
        )


class OnboardingMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MAX_ONBOARDING_MESSAGE_CHARS)


class OnboardingIn(BaseModel):
    """The onboarding chat so far: the learner's messages and the AI's follow-up questions."""

    messages: list[OnboardingMessageIn] = Field(min_length=1, max_length=MAX_ONBOARDING_MESSAGES)

    @field_validator("messages")
    @classmethod
    def check_messages(cls, value: list[OnboardingMessageIn]) -> list[OnboardingMessageIn]:
        user_messages = [m.content.strip() for m in value if m.role == "user"]
        if not user_messages or len(user_messages[0]) < MIN_ABOUT_CHARS:
            raise ValueError(SHORT_DESCRIPTION_MESSAGE)
        if len(user_messages) > MAX_ONBOARDING_USER_MESSAGES:
            raise ValueError("That's enough answers for now. Go on with the profile you have.")
        if not all(user_messages):
            raise ValueError("That's empty. Write something first, then try again.")
        return value


# ---------------------------------------------------------------- responses


class ProfileOut(BaseModel):
    goal: Goal
    experience: Experience
    focus: Focus
    heard_from: HeardFrom | None
    heard_from_other: str | None
    notes: str | None
    about: str | None
    summary: str | None
    completed_at: datetime


class DraftProfileOut(BaseModel):
    """A profile the AI read from the onboarding chat. Nothing is saved until PUT /me/profile."""

    experience: Experience
    goal: Goal
    focus: Focus
    summary: str
    about: str  # the learner's messages joined
    tracks: list[str]  # ids of available tracks, at least one
    requested_unavailable: list[str]  # subjects asked for that we don't offer (e.g. "Java")


class InterpretationOut(BaseModel):
    status: Literal["ready", "needs_more"]
    question: str | None = None  # needs_more: the one follow-up question
    profile: DraftProfileOut | None = None  # ready: the draft


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime
    last_path: str | None
    terms_version: str  # the version of the Terms and Privacy Policy the user accepted
    onboarded: bool  # the learner profile has been filled in
    profile: ProfileOut | None  # null until onboarding is done
    is_internal: bool  # the team: sees every track in full, no personal learning paths


class SessionOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int  # seconds until the access token expires
    user: UserOut


class CatalogEntryOut(BaseModel):
    """A track on the public landing page: no user data."""

    id: str
    kind: Literal["language", "skill"]
    name: str
    track_name: str
    tagline: str
    color: str
    module_count: int
    topic_count: int
    hands_on_count: int

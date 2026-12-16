"""Request and response models for accounts, the learner profile and the public catalog (docs/AUTH.md).

Validators raise ValueError with a sentence written for the learner; the 422 handler shows it as is.
"""

import re
from datetime import datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.core.learner import (
    MAX_HEARD_FROM_OTHER_CHARS,
    MAX_PROFILE_NOTES_CHARS,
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
    heard_from: HeardFrom
    heard_from_other: str | None = None
    notes: str | None = None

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
    def check_heard_from(cls, value: object) -> HeardFrom:
        return _choice(HeardFrom, value, "Pick where you heard about Underhood from the list.")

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


# ---------------------------------------------------------------- responses


class ProfileOut(BaseModel):
    goal: Goal
    experience: Experience
    focus: Focus
    heard_from: HeardFrom
    heard_from_other: str | None
    notes: str | None
    completed_at: datetime


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime
    last_path: str | None
    terms_version: str  # the version of the Terms and Privacy Policy the user accepted
    onboarded: bool  # the learner profile has been filled in
    profile: ProfileOut | None  # null until onboarding is done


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

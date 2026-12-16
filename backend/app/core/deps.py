from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.ai.client import LLMClient, get_llm
from app.content.registry import ContentRegistry, LanguageTrack, get_registry
from app.core.config import Settings, get_settings
from app.core.db import get_db
from app.core.errors import NotFoundError
from app.models import UserOwned


def get_current_user_id() -> int:
    """Single local user for now. Replace with real authentication when accounts are added;
    every table already stores user_id."""
    return 1


DB = Annotated[Session, Depends(get_db)]
UserId = Annotated[int, Depends(get_current_user_id)]
Registry = Annotated[ContentRegistry, Depends(get_registry)]
LLM = Annotated[LLMClient, Depends(get_llm)]
AppSettings = Annotated[Settings, Depends(get_settings)]


def require_track(registry: ContentRegistry, language_id: str) -> LanguageTrack:
    track = registry.get(language_id)
    if track is None:
        raise NotFoundError("We couldn't find that track. Pick one from the home page.")
    return track


def require_owned[M: UserOwned](db: Session, model: type[M], record_id: int, user_id: int) -> M:
    """Load a user's record by id. Someone else's record is reported as not found."""
    record = db.get(model, record_id)
    if record is None or record.user_id != user_id:
        raise NotFoundError(f"We couldn't find that {model.display_name}. It may have been removed.")
    return record


def get_track(language_id: str, registry: Registry) -> LanguageTrack:
    return require_track(registry, language_id)


Track = Annotated[LanguageTrack, Depends(get_track)]

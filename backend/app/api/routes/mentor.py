from fastapi import APIRouter

from app.core.deps import LLM, Registry, Track, require_track
from app.schemas import api
from app.services import mentor as svc

router = APIRouter(tags=["mentor"])


@router.post("/languages/{language_id}/mentor", response_model=api.MentorReply)
def chat_with_mentor(body: api.MentorRequest, track: Track, llm: LLM, registry: Registry):
    ref = track.require_topic(body.topic_id) if body.topic_id else None
    compare = None
    if body.compare_with and body.compare_with != track.id:  # comparing with itself is no comparison
        compare = require_track(registry, body.compare_with)
    history = [m.model_dump() for m in body.messages]
    return api.MentorReply(content=svc.chat_with_mentor(llm, track, ref, compare, history))

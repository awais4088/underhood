from app.ai.client import LLMClient, Message, complete_text
from app.ai.payloads import require_text
from app.ai.prompts import can_compare, mentor_system_prompt
from app.content.registry import LanguageTrack, TopicRef
from app.core.errors import ValidationError
from app.core.learner import AIProfile
from app.core.limits import MENTOR_HISTORY_MESSAGES

MENTOR_TEMPERATURE = 0.5


def chat_with_mentor(
    llm: LLMClient,
    track: LanguageTrack,
    ref: TopicRef | None,
    compare: LanguageTrack | None,
    history: list[Message],
    learner: AIProfile | None = None,
) -> str:
    """The conversation lives on the client; each call sends the recent history, which
    must end with the learner's message (the request schema checks that). A comparison is only
    possible between two language tracks."""
    if compare is not None and not can_compare(track, compare):
        raise ValidationError(
            "Comparisons work only between two language tracks. Pick a language track to compare with."
        )
    messages: list[Message] = [
        {"role": "system", "content": mentor_system_prompt(track, ref, compare, learner=learner)}
    ]
    messages += recent_history(history)
    return require_text(complete_text(llm, messages, temperature=MENTOR_TEMPERATURE), "mentor reply")


def recent_history(history: list[Message]) -> list[Message]:
    """The latest messages, starting with a learner message (chat APIs expect the
    conversation after the system prompt to start with the user)."""
    recent = history[-MENTOR_HISTORY_MESSAGES:]
    first_user = next((i for i, m in enumerate(recent) if m["role"] == "user"), len(recent))
    return [{"role": m["role"], "content": m["content"]} for m in recent[first_user:]]

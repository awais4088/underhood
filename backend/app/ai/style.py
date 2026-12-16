"""How every AI reply in Underhood should read, and a last-mile clean-up for prose.

Learners found replies machine-like: dashes everywhere, long winding sentences. HUMAN_VOICE goes into the
system context of every prompt; `humanize` removes the dashes that still slip through, in prose only
(fenced code blocks and inline code are left exactly as they are).
"""

import re

HUMAN_VOICE = (
    "Writing style (applies to everything you write):\n"
    "- Write like a friendly, experienced engineer explaining something to a colleague: natural, warm, "
    "confident and direct.\n"
    "- Use simple everyday words and short sentences. Say it plainly; no buzzwords, hype or filler.\n"
    "- Never use dashes as punctuation (no em dash, en dash, or a hyphen between words as a pause). "
    "Use a comma, a colon, a full stop or brackets instead. Write number ranges with 'to' (5 to 10).\n"
    "- Be convincing through clarity and concrete examples, not through length."
)

_CODE = re.compile(r"(```.*?```|`[^`\n]*`)", re.DOTALL)
_NUMBER_RANGE = re.compile(r"(?<=\d)\s?[–—]\s?(?=\d)")
_SPACED_DASH = re.compile(r"(?<=[^\s|])[ \t]+[–—-]{1,2}[ \t]+(?=[^\s|])")
_TIGHT_DASH = re.compile(r"(?<=\w)[–—](?=\w)")
_LEFTOVER_DASH = re.compile(r"[ \t]*[–—][ \t]*")


def _humanize_prose(text: str) -> str:
    text = _NUMBER_RANGE.sub(" to ", text)
    text = _SPACED_DASH.sub(", ", text)
    text = _TIGHT_DASH.sub(", ", text)
    # Whatever is left (a dash at a line start, in a table cell...) becomes a plain hyphen-free gap.
    return "\n".join(
        _LEFTOVER_DASH.sub(" ", line).strip() if "—" in line or "–" in line else line
        for line in text.split("\n")
    )


def humanize(text: str) -> str:
    """Replace dash punctuation in prose with commas or 'to'; leave code untouched."""
    parts = _CODE.split(text)
    return "".join(part if i % 2 else _humanize_prose(part) for i, part in enumerate(parts))

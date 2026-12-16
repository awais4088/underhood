"""Evaluate chat onboarding and learning paths with the real AI, on realistic personas.

For each persona: run the onboarding interpretation (answering follow-up questions with scripted
replies), save the profile and chosen tracks on a throwaway user, then build the learning path of each
chosen track. Writes a Markdown report with what the AI understood, the paths it picked, token usage,
timings and automatic checks.

It calls the app's services directly with a temporary SQLite database, so the dev database is never
touched. The AI provider and model come from backend/.env (LLM_*), as for the app.

    cd backend
    .venv/bin/python scripts/eval_personas.py --out eval-report.md
    .venv/bin/python scripts/eval_personas.py --personas 1,3 --tracks python --out eval-report.md
    .venv/bin/python scripts/eval_personas.py --dry-run --out /tmp/report.md   # no AI: checks the harness

Rate limits: it waits --sleep seconds between AI calls, the client honors Retry-After on 429s, and a call
still rate limited after the client's retries is retried after --rate-limit-wait seconds (3 times).
"""

import argparse
import json
import os
import re
import sys
import tempfile
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
# A throwaway database, set before the app's modules read the settings.
_TMP = tempfile.TemporaryDirectory(prefix="underhood-eval-")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_TMP.name) / 'eval.db'}"

from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.ai.client import AIRateLimitedError, OpenAICompatibleClient  # noqa: E402
from app.content.registry import LanguageTrack, get_registry  # noqa: E402
from app.core.config import TERMS_VERSION, get_settings  # noqa: E402
from app.core.db import Base, make_engine, utcnow  # noqa: E402
from app.core.learner import AudienceBand, LearnerProfile, audience_band  # noqa: E402
from app.models import LearningPath, User  # noqa: E402
from app.services import enrollment, onboarding, paths  # noqa: E402

GENERIC_REPLY = "I'm not sure, you decide what fits me best."
MAX_TRACKS_PER_PERSONA = 3


@dataclass
class Persona:
    name: str
    text: str
    replies: list[str] = field(default_factory=list)  # answers to follow-up questions, in order


PERSONAS = [
    Persona(
        "CS student, fundamentals",
        "I'm in my second year of a BS in Computer Science. We did C++ and a bit of Python in class. I want "
        "to get really solid on the fundamentals now and do DSA for placements later.",
        ["Python for now."],
    ),
    Persona(
        "Fresher seeking a JavaScript internship",
        "Just finished my IT degree and did a 3 month internship making React pages. Looking for a "
        "frontend internship or junior role, and I need to be strong in JavaScript for the interviews.",
    ),
    Persona(
        "Career switcher from teaching",
        "I taught high school chemistry for 8 years. For the last six months I've been learning to code on "
        "my own, mostly freeCodeCamp. I want to become a web developer.",
        ["Frontend first, I like building things people can see."],
    ),
    Persona(
        "Bootcamp graduate",
        "Graduated from a 16 week full stack bootcamp (MERN). I built a few projects but I freeze in "
        "technical interviews when they ask how things work.",
    ),
    Persona(
        "Backend Python dev, 2 years, interviews",
        "Backend developer, 2 years with Django and Postgres at a fintech startup. Preparing to interview "
        "at bigger product companies in the next couple of months.",
    ),
    Persona(
        "Frontend dev, 4 years, wants Node depth",
        "Frontend engineer for 4 years (React, TypeScript). I want to go much deeper on Node.js and backend "
        "JavaScript so I can work full stack at my company.",
    ),
    Persona(
        "Senior engineer, internals",
        "Staff engineer, 12 years, mostly Java and Go. Brushing up on Python internals (GIL, memory model, "
        "asyncio) for an upcoming senior interview loop.",
    ),
    Persona(
        "Data analyst to Python backend",
        "I'm a data analyst, SQL and pandas every day for 3 years. I want to move into backend engineering "
        "with Python and understand APIs and databases properly.",
    ),
    Persona(
        "Sysadmin to DevOps and AWS",
        "Linux sysadmin for 6 years: bash, some Ansible, lots of on-call. My company is moving to AWS and "
        "Kubernetes and I want to become a DevOps engineer.",
    ),
    Persona(
        "Mobile dev curious about databases",
        "android dev here, kotlin, 3 yrs. curious how databases actually work under the hood, indexes, "
        "transactions, that kind of stuff",
    ),
    Persona(
        "Vague beginner (should ask)",
        "I want to learn coding, please help me get better at it.",
        ["Not much, I did a little HTML in school and nothing since.", "I'd like to get a job eventually."],
    ),
    Persona(
        "Non-native English, vague (should ask)",
        "Hello sir, i am want to learn programming for doing good job in IT company. Please guide me what "
        "to do.",
        ["i am complete BSc last year, no job experience still", "javascript i think, for website making"],
    ),
    Persona(
        "Only JavaScript",
        "I'm a junior web developer, 1.5 years with PHP and jQuery. I only want JavaScript, nothing else, to "
        "get ready for a React job.",
    ),
    Persona(
        "Asks for Java (not offered)",
        "Final year student. I want to prepare Java and Spring Boot for campus placements, plus DSA.",
        ["Mostly placements, I have done only college projects."],
    ),
]


# ---------------------------------------------------------------- the AI, recorded


@dataclass
class CallRecord:
    seconds: float
    usage: dict[str, Any] | None


class RecordingLLM:
    """Wraps the client: waits between calls, retries rate limits, records timing and token usage."""

    def __init__(self, inner, sleep: float, rate_limit_wait: float) -> None:
        self.inner = inner
        self.model = inner.model
        self.sleep = sleep
        self.rate_limit_wait = rate_limit_wait
        self.records: list[CallRecord] = []
        self._last_call = 0.0

    def complete(self, messages, **kwargs) -> str:
        for attempt in range(4):
            wait = self.sleep - (time.monotonic() - self._last_call)
            if wait > 0:
                time.sleep(wait)
            started = time.monotonic()
            try:
                reply = self.inner.complete(messages, **kwargs)
            except AIRateLimitedError:
                self._last_call = time.monotonic()
                if attempt == 3:
                    raise
                print(f"    rate limited; waiting {self.rate_limit_wait:.0f}s", flush=True)
                time.sleep(self.rate_limit_wait)
                continue
            finally:
                self._last_call = time.monotonic()
            self.records.append(
                CallRecord(time.monotonic() - started, getattr(self.inner, "last_usage", None))
            )
            return reply
        raise AssertionError("unreachable")

    def take(self) -> list[CallRecord]:
        records, self.records = self.records, []
        return records


class DryRunLLM:
    """No AI: a fixed onboarding reply and a path of every third topic. Checks the harness only."""

    model = "dry-run"
    last_usage = None

    def complete(self, messages, **kwargs) -> str:
        prompt = messages[-1]["content"]
        if "Interpret this onboarding conversation" in prompt:
            asked = sum(
                1
                for m in json.loads(prompt.split("(JSON data):\n", 1)[1].split("\n\nReturn")[0])[
                    "conversation"
                ]
                if m["role"] == "assistant"
            )
            if "should ask" in prompt or (asked == 0 and "help me" in prompt):
                return json.dumps({"status": "needs_more", "question": "How much have you coded so far?"})
            return json.dumps(
                {
                    "status": "ready",
                    "experience": "fresher",
                    "goal": "interview_prep",
                    "focus": "backend",
                    "tracks": ["python", "Java"],
                    "summary": "You're a fresher preparing for interviews.",
                }
            )
        ids = [line.split(" | ")[0][2:] for line in prompt.splitlines() if line.startswith("- ")]
        picked = ids[::3][:40]
        third = len(picked) // 3
        return json.dumps(
            {
                "stages": [
                    {
                        "title": f"Stage {i + 1}",
                        "summary": "Dry run.",
                        "topic_ids": picked[i * third : (i + 1) * third],
                    }
                    for i in range(3)
                ],
                "rationale": "Dry run.",
            }
        )


def make_llm(args):
    if args.dry_run:
        return RecordingLLM(DryRunLLM(), 0, 0)
    s = get_settings()
    client = OpenAICompatibleClient(
        s.llm_base_url,
        s.llm_api_key,
        s.llm_model,
        s.llm_timeout_seconds,
        max_retries=5,
        backoff_seconds=2.0,
        max_retry_wait_seconds=120.0,  # honor long Retry-After values
        max_output_tokens=s.llm_max_output_tokens,
        reasoning_effort=s.llm_reasoning_effort,
    )
    return RecordingLLM(client, args.sleep, args.rate_limit_wait)


# ---------------------------------------------------------------- running a persona


def usage_text(records: list[CallRecord]) -> str:
    totals: dict[str, int] = {}
    for r in records:
        for key in ("prompt_tokens", "completion_tokens", "total_tokens"):
            value = (r.usage or {}).get(key)
            if isinstance(value, int):
                totals[key] = totals.get(key, 0) + value
    seconds = sum(r.seconds for r in records)
    usage = ", ".join(f"{k.removesuffix('_tokens')} {v}" for k, v in totals.items()) or "not reported"
    return f"{len(records)} AI call(s), {seconds:.1f}s, tokens: {usage}"


HISTORY = re.compile(r"\b(origins?|history|becomes a platform)\b", re.IGNORECASE)
JOB_GOALS = {"interview_prep", "upskill_at_work", "career_switch"}


def checks(track: LanguageTrack, row: LearningPath, band: AudienceBand) -> list[tuple[str, bool]]:
    ids = [t for s in row.stages for t in s["topic_ids"]]
    low, high = paths.size_bounds(band, len(track.topics))
    in_stage_order = all(
        [track.get_topic(t).index for t in s["topic_ids"]]
        == sorted(track.get_topic(t).index for t in s["topic_ids"])
        for s in row.stages
    )
    result = [
        (f"size {len(ids)} within {low} to {high}", low <= len(ids) <= high),
        (f"{len(row.stages)} stages (3 to 7)", 3 <= len(row.stages) <= 7),
        ("no unknown ids", all(track.get_topic(t) for t in ids)),
        ("no duplicates", len(ids) == len(set(ids))),
        ("curriculum order kept inside each stage", in_stage_order),
        ("no single-topic stages", all(len(s["topic_ids"]) > 1 for s in row.stages)),
        ("AI pick used (not the fallback)", row.model != paths.FALLBACK_MODEL),
    ]
    if band == AudienceBand.advanced:
        beginner = [t for t in ids if track.get_topic(t).topic.level.value == "beginner"]
        result.append((f"advanced: no beginner topics ({len(beginner)} found)", not beginner))
    if (row.profile or {}).get("goal") in JOB_GOALS:
        history = [
            track.get_topic(t).topic.title for t in ids if HISTORY.search(track.get_topic(t).topic.title)
        ]
        result.append((f"job goal: no history topics ({', '.join(history) or 'none'})", not history))
    return result


def run_persona(number: int, persona: Persona, llm, db, track_override: list[str] | None) -> str:
    registry = get_registry()
    out = [f"## {number}. {persona.name}", "", f"> {persona.text}", ""]
    messages = [{"role": "user", "content": persona.text}]
    replies = list(persona.replies)
    started = time.monotonic()
    try:
        while True:
            result = onboarding.interpret(llm, registry, messages)
            if result.status == "ready":
                break
            answer = replies.pop(0) if replies else GENERIC_REPLY
            out += [f"- **Follow-up:** {result.question}", f"  - **Reply:** {answer}"]
            messages += [
                {"role": "assistant", "content": result.question},
                {"role": "user", "content": answer},
            ]
    except Exception as exc:  # report and go on with the next persona
        out += ["", f"**Onboarding failed:** `{type(exc).__name__}: {exc}`", ""]
        return "\n".join(out)
    interpret_calls = llm.take()
    draft = result.profile
    out += [
        "",
        "**Profile:** "
        f"experience `{draft.experience}`, goal `{draft.goal}`, focus `{draft.focus}`; "
        f"tracks {', '.join(f'`{t}`' for t in draft.tracks)}; "
        f"requested unavailable: {', '.join(draft.requested_unavailable) or 'none'}",
        "",
        f"**Summary:** {draft.summary}",
        "",
        f"*Onboarding: {len(messages) // 2} follow-up(s); {usage_text(interpret_calls)}; "
        f"{time.monotonic() - started:.1f}s total*",
        "",
    ]

    profile = LearnerProfile(
        goal=draft.goal,
        experience=draft.experience,
        focus=draft.focus,
        about=draft.about,
        summary=draft.summary,
        completed_at=utcnow(),
    )
    user = User(
        name=f"Persona {number}",
        email=f"persona{number}@eval.invalid",
        password_hash="-",
        terms_version=TERMS_VERSION,
        profile=profile.model_dump(mode="json"),
    )
    db.add(user)
    db.flush()
    enrollment.choose_tracks(db, user, draft.tracks)
    db.commit()

    band = audience_band(profile.for_ai())
    track_ids = track_override or draft.tracks[:MAX_TRACKS_PER_PERSONA]
    for track_id in track_ids:
        track = registry.get(track_id)
        if track is None:
            out += [f"### {track_id}: unknown track, skipped", ""]
            continue
        started = time.monotonic()
        try:
            row = paths.build_path(db, llm, user, track)
        except Exception as exc:
            out += [f"### {track.manifest.name}", "", f"**Path failed:** `{type(exc).__name__}: {exc}`", ""]
            llm.take()
            continue
        records = llm.take()
        ids = [t for s in row.stages for t in s["topic_ids"]]
        out += [
            f"### {track.manifest.name}: {len(ids)} of {len(track.topics)} topics",
            "",
            f"*{usage_text(records)}; {time.monotonic() - started:.1f}s; model `{row.model}`*",
            "",
            f"**Rationale:** {row.rationale}",
            "",
        ]
        for number_, stage in enumerate(row.stages, start=1):
            titles = [track.get_topic(t).topic.title for t in stage["topic_ids"] if track.get_topic(t)]
            out.append(f"{number_}. **{stage['title']}** ({len(titles)}): {stage['summary']}")
            out.append(f"   {'; '.join(titles)}")
        out += ["", "Checks:"]
        out += [f"- {'PASS' if ok else 'FAIL'}: {name}" for name, ok in checks(track, row, band)]
        out.append("")
    return "\n".join(out)


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--out", required=True, help="Markdown report path")
    parser.add_argument("--personas", help="comma-separated persona numbers (1-based), default all")
    parser.add_argument("--tracks", help="comma-separated track ids to build instead of the chosen tracks")
    parser.add_argument("--sleep", type=float, default=4.0, help="seconds between AI calls (default 4)")
    parser.add_argument("--rate-limit-wait", type=float, default=60.0, help="wait after a 429 (default 60)")
    parser.add_argument("--dry-run", action="store_true", help="no AI calls: a stub checks the harness")
    args = parser.parse_args()

    selected = (
        [int(n) for n in args.personas.split(",")] if args.personas else list(range(1, len(PERSONAS) + 1))
    )
    track_override = [t.strip() for t in args.tracks.split(",")] if args.tracks else None
    settings = get_settings()
    if not args.dry_run and not settings.llm_api_key:
        print("LLM_API_KEY is not set in backend/.env.", file=sys.stderr)
        return 1

    engine = make_engine(os.environ["DATABASE_URL"])
    Base.metadata.create_all(engine)
    db = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    llm = make_llm(args)
    model = "dry run (no AI)" if args.dry_run else f"`{settings.llm_model}` at {settings.llm_base_url}"
    report = [
        "# Onboarding and learning path evaluation",
        "",
        f"Model: {model}. Run: {utcnow():%Y-%m-%d %H:%M} UTC. Personas: {', '.join(map(str, selected))}.",
        "",
    ]
    for number in selected:
        persona = PERSONAS[number - 1]
        print(f"[{number}] {persona.name}", flush=True)
        report.append(run_persona(number, persona, llm, db, track_override))
        Path(args.out).write_text("\n".join(report), encoding="utf-8")  # keep partial results
    db.close()
    engine.dispose()
    print(f"Report written to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

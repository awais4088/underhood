# Chat onboarding and personal learning paths

The contract between backend and frontend for: chat-based onboarding, the learner profile it produces,
personal learning paths per track, and internal users. Status: backend implemented (2026-12-16); see
"Backend implementation notes" at the end for details the sections above leave open.

## Why

A fresher looking for an internship doesn't need 186 JavaScript topics. Learners tell us about
themselves in their own words; the AI turns that into a profile and, per track, picks and orders the
topics that person needs. Internal users (the team) keep the full curriculum.

## Database (Alembic from now on)

`create_all` can't add columns to existing tables, which broke sign-up once. The backend now uses
**Alembic**: a baseline migration matching the current models, applied on startup (existing
databases are stamped at the baseline first, then upgraded). Every schema change from now on is a
migration.

- `users.is_internal` boolean, default false. Set with `make internal-user email=you@example.com`
  (and `off=1` to unset). The user payload exposes `is_internal`.
- Learner profile gains `about` (the learner's own words, 20 to 600 characters) and `summary` (one
  plain sentence the AI writes about them, shown back to them). `notes` is folded into `about`.
  `heard_from` becomes optional. Existing profiles without `about` stay valid.
- New table `learning_paths`: user_id, language_id, stages (JSON), rationale, profile snapshot (JSON),
  model, created_at; unique on (user_id, language_id).

## Chat onboarding API

`POST /api/auth/me/onboarding/interpret` (signed in; rate-limited per user, 20 per hour)

Request: `{ "messages": [{ "role": "user" | "assistant", "content": "..." }] }`. The conversation so
far. The first user message must be at least 20 characters (422 `invalid_request`: "Tell us a little
more about yourself (at least 20 characters)."); each message is at most 600 characters; at most
4 user messages (see "Clarifying questions" below).

Response 200, one of:

- `{ "status": "needs_more", "question": "...", "profile": null }`: the AI needs one specific detail
  (at most 3 follow-ups; on the 4th user message the AI must decide with sensible defaults).
- `{ "status": "ready", "question": null, "profile": { "experience", "goal", "focus", "summary",
  "about", "tracks", "requested_unavailable" } }`: a draft; nothing is saved. `about` is the user's
  messages joined with newlines (cut at a word to 600 characters, the profile's limit). Enums as in
  `docs/AUTH.md`.

AI errors use the usual codes (`ai_not_configured`, `ai_unavailable`, ...). The frontend then falls
back to the manual choice cards, so onboarding never blocks.

`PUT /api/auth/me/profile` saves (now also accepts `about`, `summary`; `heard_from` optional).
Saving a changed profile deletes the learning paths of tracks the learner has not started (no
progress, no attempts), so they are rebuilt for the new profile; started tracks keep theirs.

The free text is untrusted data in every prompt (described, never obeyed). `heard_from` never goes to
the AI.

## Clarifying questions, chosen tracks and the profile-building step (added 2026-12-16)

- **Clarifying questions:** the AI asks whenever something that matters is unclear: experience, goal,
  or which track(s) they want. One short question at a time, at most 3 follow-ups, then it decides
  with sensible defaults. So up to 4 user messages.
- **Chosen tracks:** the `ready` profile gains `tracks`: the ids of the available tracks the learner
  asked for or clearly needs (at least 1; "I only want JavaScript" → `["javascript"]`; no preference
  → the AI picks the best fit, at most 2). It also gains `requested_unavailable`: subjects they asked
  for that we don't offer (e.g. `["Java"]`), shown back honestly ("Java isn't available yet; we've
  noted your interest").
- Saved on the account: table `user_tracks` (user_id, language_id, added_at, unique pair), and
  `track_requests` (user_id, subject, created_at) to measure demand for new subjects (never sent to
  the AI, never shown to other users). `PUT /api/auth/me/profile` accepts `tracks` and
  `requested_unavailable`.
- **Track list:** `GET /api/languages` adds `enrolled: bool` per track. Internal users: all
  enrolled. Learners: Home, the header's track switcher and the sidebar show enrolled tracks only;
  an "Add a track" dialog lists the others. `POST /api/auth/me/tracks/{id}` adds a track,
  `DELETE /api/auth/me/tracks/{id}` removes one (only if it has no progress; 409 `track_in_use`
  otherwise, with a friendly message). Opening a track that isn't enrolled offers "Add this track".
- **Building your profile:** after "Looks right", the frontend shows a short animated "Building
  your profile" sequence (your level, your goal, your tracks, your first path) while it saves the
  profile and builds the learning path of the first chosen track, then lands on Home. Real work,
  no fake percentages; respects reduced motion.

## Learning paths API

- `GET /api/languages/{id}/path` → 200 `Path`, or 404 `path_not_built` when the learner has none
  yet. Internal users and learners without a profile get `{ "kind": "full" }` (never 404).
- `POST /api/languages/{id}/path` → 200 `Path`. Builds it with one AI call if missing (idempotent:
  returns the existing one). 409-free; concurrent calls get the same path.

```json
{
  "kind": "personal",
  "rationale": "Two or three plain sentences on why these topics, addressed to the learner.",
  "stages": [
    { "title": "Core language", "summary": "One line.", "topic_ids": ["js-...", "..."] }
  ],
  "topic_count": 34,
  "full_topic_count": 186,
  "created_at": "..."
}
```

Rules the server enforces on the AI's pick: only known topic ids, no duplicates, 3 to 7 stages, a
sensible size for the learner (validated range, e.g. 12 to 80 topics), and **curriculum order is
kept** (topics are sorted by their position in the curriculum; stages follow in that order), so a
topic never comes before one it builds on.

## How the path changes the track (personal paths only)

- `GET /api/languages/{id}` returns the learner's view: `modules` become the path's stages (each with
  `id` = `stage-1`..., `title`, `summary`, and only the path's topics, in path order) and the response
  adds `path: { kind, rationale, topic_count, full_topic_count }`. Full kind: unchanged.
- Unlocking follows the path order. Progress, the track score and Home's counts are computed over
  the path's topics only.
- A topic outside the path: 404 `not_in_path` ("This topic isn't part of your learning path.").
- Lessons stay cached per audience band (beginner, intermediate, advanced), as now.

## Frontend

- `/onboarding` is a chat: the assistant greets and asks the learner to describe themselves (what
  they do, experience, what they want). Textarea with a live "at least 20 characters" hint, example
  chips that fill the box, typing indicator, follow-up questions as chat bubbles, then a "Here's what
  I understood" card (summary sentence + editable level, goal and focus chips) with "Looks right".
  An optional one-tap "How did you hear about us?" at the end. AI unavailable: the choice cards.
- Opening a track with no path shows "Building your learning path" (calls POST), then the track.
  The track overview shows the path header: "Your path: 34 of 186 topics", the rationale, and the
  stages. Internal users see the full track as now.
- Settings, Learning profile: the learner's own words (editable, re-interpreted by the AI on save),
  the derived chips, and the note that started tracks keep their path.
- The landing page sells this: a new punch line and a section on the personal path.

## Backend implementation notes (2026-12-16)

Details the contract above leaves open, as built. Deviations from the text above are marked **(changed)**.

### Onboarding

- **(changed)** Responses always carry all three keys: `status`, `question` (null when ready) and
  `profile` (null when asking).
- Unknown values from the AI never fail the request: they map to the closest id ("Senior Engineer" →
  `senior`, "Full-Stack" → `fullstack`), else to defaults: experience `junior` (the app's neutral
  level), goal `learn_fundamentals`, focus `not_sure`. An empty summary gets a plain default sentence.
- `tracks` are matched against the available tracks by id or name. An unknown value that looks like a
  subject (at most 4 words) moves to `requested_unavailable`; anything else is dropped. If no
  available track remains, the first programming-language track is used.
- Rate limit: 20 per user per hour (`ONBOARDING_RATE_LIMIT_*`), `429 too_many_attempts` with
  `Retry-After` and its own detail ("You've sent a lot of messages in a short time...").
- AI failures use the usual codes (see "AI error codes" below); the frontend falls back to the choice
  cards.

### Profile (`PUT /api/auth/me/profile`)

- New optional fields: `about` (20 to 600 characters), `summary` (at most 300), `tracks` (known ids,
  else 422 "Pick tracks from the list."), `requested_unavailable` (at most 5 subjects of at most 60
  characters). `heard_from` and `heard_from_other` are optional (null allowed). The `profile` in the
  user payload gains `about` and `summary` (null for older profiles); `heard_from` can be null.
- **Omitted optional fields keep their saved values** (`notes`, `about`, `summary`, `heard_from`,
  `heard_from_other`); sending `null` clears one. `tracks` and `requested_unavailable` only ever add,
  so omitting them changes nothing. If `about` changes and `summary` is omitted, the summary is cleared
  (null), since it described the old words. `heard_from_other` is kept only when `heard_from` is
  `other`. `goal`, `experience` and `focus` are always required.
- The AI reads `about` (or, for older profiles, `notes`) as the learner's notes. `summary`,
  `heard_from` and `track_requests` never reach the AI.
- "A changed profile" means goal, experience, focus or the learner's words changed (`heard_from` and
  `summary` don't count). A track counts as started once a topic is marked read or has any quiz,
  practice or interview attempt (in any state).
- `tracks` are added to the learner's tracks; nothing is removed by saving a profile, and tracks with
  progress are always kept.

### The learner's tracks

- No `user_tracks` rows yet: learners without a profile, and internal users, have every track; a
  learner with a profile has the tracks they have progress in, or every track if they have none. The
  first add or remove writes that set down first, so nothing is lost.
- `POST /api/auth/me/tracks/{id}` → 204 (idempotent; 404 `not_found` for an unknown track).
  `DELETE /api/auth/me/tracks/{id}` → 204 (also when it isn't one of theirs); 409 `track_in_use` when
  it has progress; **(added)** 409 `last_track` when it is the learner's last track ("Keep at least one
  track. Add another before removing this one.").
- `GET /api/languages` and `GET /api/languages/{id}` carry `enrolled`. For a track that isn't one of
  the learner's, the track detail and its evaluation answer normally (with `enrolled: false`); the path
  endpoints and every topic endpoint (topic, lesson, read mark, quiz, practice, interviews and their
  per-topic lists) answer `409 track_not_added`. Existing attempts stay reachable by id; the mentor is
  not restricted.

### Paths

- Size bounds by audience band (`app/services/paths.py`): beginner (student, fresher) 12 to 45,
  intermediate (junior) 20 to 70, advanced (mid, senior) 15 to 80 topics, each clamped to the track's
  size; 3 to 7 stages (fewer only for a track with fewer than 3 topics).
- The server drops unknown ids (more than 10% unknown makes the pick unusable) and repeats, sorts the
  topics by curriculum position and starts each stage at its earliest topic, so stages follow the
  curriculum too. Topics the learner already started are always added, and a beginner always gets the
  track's first topic.
- An unusable pick (out of bounds, wrong stage count, too many unknown ids, or a reply that isn't the
  requested JSON, including a reply cut off twice) is asked for once more with a correction note in the
  system prompt; if that fails too, or no AI is configured, a deterministic pick is stored (topics at
  the band's levels spread over the track, stages by module; `model` is `fallback`). Other AI errors
  (rate limited, unreachable, timeout, key rejected) are returned with their usual codes and nothing is
  stored, so the frontend can retry.
- **(changed)** `{ "kind": "full" }` responses also carry `rationale: null`, `stages: []`,
  `created_at: null` and `topic_count` = `full_topic_count` = the track's size, so `Path` has one shape.
- **(added)** `GET /api/languages` has `path` per track, and `GET /api/languages/{id}` has the same:
  `{ kind: "personal", rationale, topic_count, full_topic_count }` with a path; `{ kind: "full",
  rationale: null, topic_count, full_topic_count }` for internal users and learners without a profile;
  `null` when the learner gets a personal path that isn't built yet (the track is then shown in full
  until it is). The list's progress, counts, next topic and scores are computed over the path too.
  Each module gains `summary`: a stage's one-line summary (also in
  `description`), null for curriculum modules. Concepts' `module_id`, `module_title` and `index`
  follow the stages; `module_category` on the topic page stays the topic's real module category.
- `next_topic.module_title` (and every concept's `module_title`) is the stage title on a path.
- Unlocking along a path is strictly in path order: the first topic is open, each next one opens when
  the previous quiz is passed, and a stage opens when the previous stage is complete. Passed topics
  are always open. The topic page's previous and next links follow the path.
- Counts, progress, the track score (and `topics_available` for coding) cover the path's topics only;
  attempts on topics outside it are ignored (see docs/SCORING.md).

### Error codes (for `frontend/src/lib/errors.js`)

| Code | Status | Detail | Suggested frontend handling |
|---|---|---|---|
| `path_not_built` | 404 | "Your learning path for this track isn't ready yet." | Not an error: call `POST .../path` and show "Building your learning path" |
| `not_in_path` | 404 | "This topic isn't part of your learning path." | Title "Not in your path", action back to the track overview |
| `track_not_added` | 409 | "Add this track to start it." | Show "Add this track" (`POST /api/auth/me/tracks/{id}`), then retry |
| `track_in_use` | 409 | "You've already started this track, so it stays in your list. Your progress is kept." | Show the detail in the "Add a track" dialog; keep the track |
| `last_track` | 409 | "Keep at least one track. Add another before removing this one." | Show the detail inline |

### AI error codes (interpret and path build)

There is no `ai_unavailable` code. The AI errors every endpoint can return (docs/ARCHITECTURE.md,
"Errors") are: `ai_not_configured` (503), `ai_key_rejected` (503), `ai_rate_limited` (502),
`ai_unreachable` (502), `ai_timeout` (502), `ai_reply_too_long` (502), `ai_bad_reply` (502) and
`ai_error` (502). Treat any code starting with `ai_` as "AI unavailable".

- `POST /api/auth/me/onboarding/interpret` can return all of them (the frontend shows the choice cards).
- `POST /api/languages/{id}/path` never returns `ai_not_configured`, `ai_reply_too_long` or
  `ai_bad_reply`: those end in the deterministic path. It can return `ai_key_rejected`,
  `ai_rate_limited`, `ai_unreachable`, `ai_timeout` and `ai_error`; nothing is stored, so retrying is
  safe.

### Evaluating with the real AI

`backend/scripts/eval_personas.py` runs 14 written personas (students, freshers, career switchers,
experienced engineers, two vague ones that should trigger a follow-up, one in non-native English, one
asking only for JavaScript and one asking for Java) through onboarding (scripted follow-up answers) and
builds the paths of their chosen tracks, against the AI configured in `backend/.env`, with a throwaway
SQLite database. The Markdown report has the persona, the follow-up Q/A, the profile, summary, tracks
and requested subjects, and per track the topic count, the stages with topic titles, the rationale,
token usage, timing and automatic checks (size in bounds, 3 to 7 stages, known ids, no duplicates,
curriculum order, the AI's pick used rather than the fallback, the first topic present for beginners).

```bash
cd backend
.venv/bin/python scripts/eval_personas.py --out eval-report.md                 # all personas
.venv/bin/python scripts/eval_personas.py --personas 1,3 --tracks python --out eval-report.md
.venv/bin/python scripts/eval_personas.py --dry-run --out /tmp/report.md       # no AI: checks the harness
```

It waits `--sleep` seconds (default 4) between AI calls, honors `Retry-After` (up to 120 s per wait),
and waits `--rate-limit-wait` (default 60 s) after a call that is still rate limited.

## Internal users get the best results (added 2026-12-16)

Internal users (`make internal-user email=...`) see every track in full (no path) and get the best AI
output we can produce:

- **Model and reasoning:** every AI call runs on `LLM_MODEL` with `LLM_INTERNAL_REASONING_EFFORT`
  (default `high`; learners use `LLM_REASONING_EFFORT`). The main model is preferred: when it is
  busy, the request waits for it once (up to 20 seconds), then a fallback model answers rather than
  the request failing.
- **Lessons:** the `complete` edition (a fourth lesson band, cached and shared by internal users):
  every subtopic in full depth, internals, edge cases, real-world use and five interview questions,
  1,200 to 2,000 words. Internal users always get it, even for topics they opened before.
- **Profile:** their learning profile still shapes the mentor, quizzes and interviews (level and goal).

Trade-off: deeper reasoning uses more tokens, so on a free provider tier internal requests are slower
and wait more often for the per-minute limit.

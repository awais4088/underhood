# Architecture

Two parts:

- `backend/`: a FastAPI API.
- `frontend/`: a React + Vite app that calls the API through React Query hooks.

Every **track** is defined entirely by content files: a programming language
(`kind: language`) or an engineering skill such as DevOps or databases
(`kind: skill`). The code treats all tracks the same way; the few differences
(wording, comparisons, the practice format) come from the track's `kind`,
its `editor.runner` and each topic's `hands_on` flag. The content folder is still
`content/languages/` and the API paths still say `/api/languages/...` for every track.

Related docs:

- [SCORING.md](SCORING.md): how scores are calculated.
- [ADDING_A_LANGUAGE.md](ADDING_A_LANGUAGE.md): how to add a track (language or skill).
- [AUTH.md](AUTH.md): accounts, tokens, the learner profile (the backend/frontend contract).
- [LEARNING_PATHS.md](LEARNING_PATHS.md): chat onboarding, chosen tracks, personal learning paths,
  internal users (contract and implementation notes).

## Backend

### Layers

```
content/languages/<id>/*.yaml ──► content registry ─┐
                                                     ├─► services ──► api routes ──► HTTP
database (SQLAlchemy models) ───────────────────────┤        │
AI client + prompts ────────────────────────────────┘        └─► serializers ──► response schemas
```

Each layer only calls the layers below it.

| Layer | Folder | Responsibility |
|---|---|---|
| Content | `app/content/` | Loads and validates every language folder at startup and serves it from memory. `schemas.py` defines the file format; `registry.py` loads it, indexes topics in learning order and resolves module prerequisites. |
| Models | `app/models/` | Database tables. Rows store the language and topic as string ids from the content files. User-owned tables inherit `UserOwned`, which adds `user_id`. Every schema change is an Alembic migration (`backend/migrations/`, see "Database migrations"). |
| AI | `app/ai/` | `client.py` talks to any OpenAI-compatible API (retries rate limits and provider errors) and extracts JSON from replies. `payloads.py` validates every AI reply before anything is stored. `prompts.py` builds every prompt from a track's `language.yaml` and curriculum. |
| Services | `app/services/` | All business rules: unlocking and access (`progress.require_unlocked`, `progress.require_interviewable`), assessments, challenges, interviews, mentor, lessons, mastery and scoring. They take plain arguments and raise errors from `app/core/errors.py`, so they don't depend on FastAPI. |
| API | `app/api/` | Thin route handlers: resolve dependencies (track, owned record), call at most one service, then serialize the result. `serializers.py` turns internal objects into response models. |
| Schemas | `app/schemas/api.py` | Pydantic request and response models: the API contract the frontend relies on. |
| Core | `app/core/` | Settings (`config.py`), input size limits (`limits.py`), database engine, session and the `UTCDateTime` column type (`db.py`), shared FastAPI dependencies (`deps.py`), and domain errors (`errors.py`). |

### Naming conventions

- **Services:**
  - `start_<thing>`, `submit_<thing>`, `abandon_<thing>` and `list_<things>` for
    attempts.
  - `get_<thing>` for reads; `regenerate_lesson`, `chat_with_mentor`.
  - `<verb>_interview` for interview steps: `answer_`, `continue_`, `abandon_`.
  - Starting an attempt builds the user's `TrackState` and checks access itself
    (`progress.require_unlocked` / `require_interviewable`), so the access rules
    live in one place. The lesson, lesson rewrite and "mark as read" routes check
    `progress.require_unlocked` too, before any AI call: a locked topic is fully
    locked, and the 403 names the topic to complete first (`unlock_blocker`).
- **Route handlers** that perform an action call exactly one service function and
  share its name (`start_assessment` → `svc.start_assessment`). Read-only
  handlers that only load or build something and serialize it (`get_assessment`,
  `get_language`, `get_topic`, `get_evaluation`, `list_languages`) are named after
  what they return. Route modules import their service as `svc` (languages.py
  imports `lessons` and `progress` by name, as it uses both).
- **Dependencies:**
  - `require_track` and `require_owned` (in `core/deps.py`) and
    `LanguageTrack.require_topic` return the object or raise "not found".
  - A record that belongs to another user is reported as not found.
  - Type aliases `DB`, `LLM`, `Track`, `UserId`, `CurrentUser`, `Learner` and
    `AppSettings` keep handler signatures short.
- **Private helpers** start with `_` and stay in the module that uses them.

### A request, step by step

`POST /api/languages/python/topics/decorators/assessments`:

1. `routes/assessments.py::start_assessment` gets its dependencies:
   - the `Track` for `python` from the registry (404 if unknown),
   - a database session, the LLM client, the user id and the settings.
2. It calls `services/assessments.py::start_assessment`, which:
   - builds the user's `TrackState` with `progress.build_track_state` (each
     concept's status and whether it is unlocked),
   - checks access with `progress.require_unlocked` (404 if the topic is unknown,
     403 if it is locked),
   - asks the AI for questions with `prompts.assessment_messages`,
   - validates the reply with `payloads.parse_questions` (malformed questions are
     dropped; too few usable questions is a 502),
   - abandons any unfinished assessment for the topic and saves the new attempt.
3. `serializers.assessment` removes the answer keys unless the attempt is
   completed and returns `AssessmentOut`.

### Accounts and authentication

The contract is [AUTH.md](AUTH.md). In the code:

- `core/security.py`: Argon2id password hashing (with a dummy check for unknown emails) and HS256 JWTs.
- `core/rate_limit.py`: the in-process sliding-window limiter for sign-in and sign-up, one per app
  (`app.state.auth_limiter`, created in `main.py`; per IP and per email).
- `core/deps.py`: `get_current_user_id` reads `Authorization: Bearer`, accepts only `type=access`
  tokens and raises `auth_required` or `token_expired`. `CurrentUser` loads the user; `Learner` is the
  AI-relevant part of their profile.
- `api/router.py`: everything is mounted on a `protected` router whose dependency is
  `get_current_user_id`; only health, the catalog and the sign-in routes are on the public router
  (`/api/auth/me...` require a token through `CurrentUser`). `tests/test_auth.py` walks every route.
- `services/auth.py`: sign-up, sign-in, refresh rotation with reuse detection (and a 15-second grace for
  concurrent refreshes), sign-out, the profile, deleting an account (every table with a `user_id` column,
  plus interview turns).
- Records belong to a user through `user_id` (`UserOwned`); `require_owned` reports someone else's
  record as not found. Data from before accounts belongs to user 1, the first account.

### Learner profile and personalization

- `core/learner.py` defines the profile (stable enum ids) and the audience bands. Prompts only ever get
  `AIProfile` (goal, experience, focus, notes): where the learner heard about Underhood never reaches the
  AI.
- `ai/prompts.py`: every builder that serves one learner takes `learner=` and adds `learner_context`
  (plain description, adaptation rules, notes as JSON data with `UNTRUSTED_LEARNER_NOTES_RULE`) to the
  system prompt. Without a profile the wording is unchanged. Lessons take `audience=` (a band) instead.
- Profile changes only affect what hasn't started: `services/learners.py` snapshots the profile on every
  new quiz, practice exercise and interview (`learner_snapshots`, a separate table from before migrations
  existed) and every later AI step reads the snapshot.
  `services/lessons.py` caches lessons per band (`lesson_variants`; old `lessons` rows are the
  intermediate variant) and records the band a user first saw per topic (`user_lessons`).

### Chat onboarding, chosen tracks and learning paths

The contract is [LEARNING_PATHS.md](LEARNING_PATHS.md). In the code:

- `services/onboarding.py`: one AI call (`prompts.onboarding_messages`, `payloads.parse_interpretation`)
  turns the chat into a draft profile or one follow-up question; unknown enum values map to the closest
  id (`core/learner.py`, `closest_*`). Nothing is saved.
- `services/enrollment.py`: the learner's tracks (`user_tracks`) and subjects asked for that we don't
  offer (`track_requests`); implicit tracks for accounts from before tracks could be chosen.
- `services/paths.py`: builds a path with one AI call (`prompts.path_messages` gets a compact
  curriculum listing), validates and orders the pick, retries once with a correction note, falls back
  to a deterministic pick. `layout` turns a path into a `LanguageTrack` whose modules are the stages.
- `services/progress.py`: `build_track_state` looks the path up for the user; `TrackState.layout` is
  the path's view (or the track itself) and every unlock, count and score is computed over it. Concepts
  keep their curriculum `ref` (prompts see the real module) and carry `unit`, their place in the view.
  `require_topic` is the access rule for every topic endpoint (`track_not_added`, `not_in_path`).
- `services/activity.py`: which topics and tracks a learner has started (progress or attempts).
- `app/cli.py`: `python -m app.cli internal-user EMAIL [--off]` (`make internal-user`).

### Database migrations

Alembic, in `backend/migrations/` (config `backend/alembic.ini`; the database URL comes from the app
settings). `app/core/migrations.py::migrate` runs at startup: a fresh database is upgraded to head; a
database created by the old `create_all` (tables but no `alembic_version`) is stamped at
`0001_baseline`, which matches that schema exactly, then upgraded; a versioned one is upgraded. On
PostgreSQL an advisory lock serializes concurrent starts. **Every schema change is a migration:** change
the models, run `make migration m="..."` (autogenerate), review the file, restart. Tests build their
SQLite database with `create_all` for speed; `tests/test_migrations.py` runs the migrations on an empty
database and on a pre-migration one and fails if the result differs from the models.

| Revision | What |
|---|---|
| `0001_baseline` | The schema `create_all` built before migrations |
| `0002_learning_paths` | `users.is_internal`; tables `learning_paths`, `user_tracks`, `track_requests` |

### Errors

Every error is converted to one JSON shape by `app/api/error_handlers.py` (registered in `main.py`):

```json
{"detail": "This took the AI too long to write. Try again.", "code": "ai_reply_too_long"}
```

`detail` is written for the learner (plain words: what happened and the one thing to do next; no status
codes or technical terms) and the frontend shows it as is. `code` is stable and lets the frontend pick a
title and an action (`frontend/src/lib/errors.js`). Technical detail (the AI provider's status and reply,
the model, validation errors, stack traces) goes to the server log only: AI failures are logged as
warnings with the provider's status and a snippet of its reply.

| Code | Status | Raised by | When |
|---|---|---|---|
| `not_found` | 404 | `NotFoundError`, unknown API route | Unknown track, topic or record (someone else's record counts as unknown) |
| `locked` | 403 | `LockedError` | The topic isn't unlocked yet (lesson, "mark as read", quiz, practice), or its interviews aren't (quiz not passed) |
| `conflict` | 409 | `ConflictError` | Wrong state (already finished) or a concurrent request won |
| `invalid_request` | 422 | `ValidationError`, request validation | The request doesn't fit the record (wrong number of answers), or the body failed validation. For body validation, `detail` is our own validator's message when there is one ("Your message is too long…"), otherwise a generic sentence; the field-level detail is under `errors` for debugging |
| `auth_required` | 401 | `AuthRequiredError` | No, malformed or invalid access token ("Please sign in to continue.") |
| `token_expired` | 401 | `TokenExpiredError` | The access token expired; the frontend refreshes and retries |
| `invalid_credentials` | 401 | `InvalidCredentialsError` | Wrong email or password (same message for both); wrong password when deleting the account |
| `session_expired` | 401 | `SessionExpiredError` | The refresh cookie is missing, expired, revoked or reused |
| `email_taken` | 409 | `EmailTakenError` | Sign-up with an email that has an account |
| `too_many_attempts` | 429 | `TooManyAttemptsError` | Sign-in/sign-up rate limit, or the chat onboarding's per-user limit (with `Retry-After`) |
| `not_in_path` | 404 | `NotInPathError` | A topic of the track that isn't in the learner's learning path |
| `path_not_built` | 404 | `PathNotBuiltError` | `GET .../path` before the learner's path is built (POST builds it) |
| `track_not_added` | 409 | `TrackNotAddedError` | A topic or path endpoint of a track that isn't one of the learner's |
| `track_in_use` | 409 | `TrackInUseError` | Removing a track the learner has progress in |
| `last_track` | 409 | `LastTrackError` | Removing the learner's only track |
| `bad_request` | 4xx | other HTTP errors | Anything else the request got wrong |
| `server_error` | 500 | any unexpected exception | A bug; logged with the stack trace |
| `ai_not_configured` | 503 | `AINotConfiguredError` | `LLM_API_KEY` isn't set |
| `ai_key_rejected` | 503 | `AIKeyRejectedError` | The provider answered 401/403 |
| `ai_rate_limited` | 502 | `AIRateLimitedError` | Still 429 after every retry |
| `ai_unreachable` | 502 | `AIUnreachableError` | The provider couldn't be reached |
| `ai_timeout` | 502 | `AITimeoutError` | No reply within `LLM_TIMEOUT_SECONDS` |
| `ai_reply_too_long` | 502 | `AIReplyCutOffError` | The reply stopped at the output limit, even after the automatic retry |
| `ai_bad_reply` | 502 | `AIBadReplyError` | An empty, non-JSON or incomplete reply (see below) |
| `ai_error` | 502 | `AIError` | Any other provider failure (e.g. a 5xx after retries) |

A reply cut off at the model's output limit is never used. Lessons are written again once with a condensed
prompt (`lesson_messages(..., condensed=True)`: shorter, fewer examples, still complete), so a long lesson
never surfaces as an error. JSON replies (`complete_json`: quizzes, grading, practice, reviews, interview
reports) and plain-text replies (`complete_text`: interviewer questions, the mentor) are asked for once more
with a note in the system prompt to answer more briefly. Only a second cut-off is an `ai_reply_too_long`.

### AI replies are untrusted

- Every AI reply is checked by `app/ai/payloads.py` **before** anything is saved.
  Harmless variations are coerced (a list of lines becomes one string, `"85"`
  becomes 85); anything else is an `AIBadReplyError` (502), so the user can retry instead
  of ending up with a record that breaks every later read.
- A grading or evaluation that leaves an answer, a competency or (for
  multi-concept interviews) a concept unscored is an error, never a silent 0. The
  attempt stays in progress: resubmit the assessment, or call `/continue` on the
  interview.
- Candidate text (short answers, interview answers) is sent to the AI only as JSON
  string values, and those prompts tell the AI to treat it as data and ignore any
  instructions inside it.

### Practice formats

Practice exercises are `ChallengeAttempt` rows with the same lifecycle (in progress,
completed, abandoned) whatever their format. The format (`PracticeFormat` in
`content/schemas.py`) is stored on every challenge as `format`:

| Format | When | How it is scored |
|---|---|---|
| `function` | `editor.runner` is a function runner (JavaScript, Python) | Tests run in the browser; the client reports tests passed |
| `query` | `editor.runner` is in `QUERY_RUNNERS` (the PGlite SQL runner) | SQL tests run in the browser against a fresh PostgreSQL; the client reports tests passed |
| `review` | `editor.runner` is null, or a topic sets `practice: review` | The AI grades the answer against the hidden rubric on submit (`task_review_messages`, `parse_task_review`); server-side score |

Only hands-on topics (`hands_on: true`) have practice; starting one on a conceptual
topic is a 422. A review is stored inside the challenge JSON (`challenge["review"]`) and
returned as `review` in `ChallengeOut`, so no table changed. Hidden fields
(`solution`, `solution_explanation`, `rubric`, `reference_answer`) are removed until the
attempt is completed.

### How tracks stay track-agnostic

- **Content:** each track's knowledge lives in `content/languages/<id>/`.
  `language.yaml` holds the AI's expertise, runtime facts, conventions and
  "never confuse" rules. `curriculum.yaml` holds the modules, topics and
  subtopics.
- **Prompts:** every prompt is built from that content. The mentor, interviewer
  and graders are track-specific because of the content, not because of code.
  Skill tracks are worded as "the <track> track" (tools, commands, configuration)
  rather than a language; conceptual topics get plain-language lessons, quizzes
  without code questions, and interviews without live coding.
- **Scoring:** scores are always calculated per track. Interviews only include
  topics from the same track. A mentor comparison with another language happens
  only when the request asks for it (`compare_with`), and only between two
  language tracks (otherwise 422).
- **Aligned sections:** OOP and DSA modules use the same module and topic ids
  in every language track, so the same concept can be compared across them
  (`registry.equivalents`; skill tracks have none).
- **Tests enforce it:** `tests/test_content.py` fails if backend code names a
  track (any registered track's id, name or editor file extension, as an
  identifier or string literal), if language tracks are not at parity in breadth, or if
  the OOP and DSA sections don't line up. The content schema's own vocabulary
  (category values, `QUERY_RUNNERS`) in `app/content/schemas.py` is exempt: a
  skill track's file extension can equal a category name (`.sql`, category `sql`).

### Where to change what

| To change… | Edit |
|---|---|
| A track's topics, order or module prerequisites | `content/languages/<id>/curriculum.yaml` |
| How the AI talks about a track | `content/languages/<id>/language.yaml` (`ai:`) |
| Whether a topic has practice and code questions | `hands_on` (and optional `practice: review`) on the topic in `curriculum.yaml` |
| A lesson by hand | Add `content/languages/<id>/lessons/<topic-id>.md` |
| Thresholds, weights, question counts | `backend/.env` (all settings are in `app/core/config.py`) |
| The AI provider or model | `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL` in `backend/.env` |
| Prompt wording | `app/ai/prompts.py` |
| Scoring formulas | `app/services/scoring.py` (and update `docs/SCORING.md`) |
| Mastery statuses, unlocking (`compute_unlocks`), weak areas | `app/services/progress.py` |
| A new endpoint | A service function in `app/services/`, a route in `app/api/routes/`, models in `app/schemas/api.py` |
| A new table or column | `app/models/__init__.py`, then `make migration m="..."` and review the migration. Use `UTCDateTime()` for timestamp columns. |
| Onboarding and path prompts | `onboarding_messages`, `path_messages` and `PATH_GUIDANCE` in `app/ai/prompts.py` |
| Path size bounds, fallback pick | `SIZE_BOUNDS`, `FALLBACK_LEVELS` in `app/services/paths.py` |
| Input size limits | `app/core/limits.py` |
| Token lifetimes, cookie, rate limits | `JWT_SECRET`, `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS`, `COOKIE_SECURE`, `AUTH_RATE_LIMIT_*` in `backend/.env` |
| Terms version | `TERMS_VERSION` in `app/core/config.py` (with the frontend's terms pages) |
| How the AI adapts to a learner | `learner_context` and `LESSON_READERS` in `app/ai/prompts.py` |
| Reserved track ids | `RESERVED_TRACK_IDS` in `app/content/registry.py` |

### Folder tree

```
backend/
  pyproject.toml          ruff (lint/format) and pytest config
  requirements.txt        runtime dependencies
  requirements-dev.txt    + pytest, ruff
  .env.example            every setting, with provider examples
  app/
    main.py               app factory, startup (load content, run migrations)
    cli.py                admin commands (internal users)
    core/
      config.py           Settings (env / .env)
      db.py               engine, session, Base, UTCDateTime, init_db (create_all, tests only)
      migrations.py       Alembic at startup: stamp pre-migration databases, upgrade to head
      deps.py             FastAPI dependencies: DB, LLM, Track, UserId, CurrentUser, Learner, require_* helpers
      errors.py           domain and auth errors (each with a code)
      limits.py           input size limits shared by schemas and services
      learner.py          learner profile enums, AIProfile, audience bands
      security.py         Argon2 password hashing, JWT access/refresh tokens
      rate_limit.py       sliding-window limiter for sign-in, sign-up and the chat onboarding
    content/
      schemas.py          format of language.yaml and curriculum.yaml
      registry.py         loads all tracks; LanguageTrack, TopicRef
    models/
      __init__.py         tables: User, AuthSession, TopicProgress, Lesson, LessonVariant, UserLesson,
                          LearnerSnapshot, AssessmentAttempt, ChallengeAttempt, InterviewSession,
                          InterviewTurn, LearningPath, UserTrack, TrackRequest
    ai/
      client.py           OpenAI-compatible client, AI errors, retries, JSON extraction, get_llm
      payloads.py         validation of every AI reply before it is stored
      prompts.py          all prompt builders
    services/
      progress.py         per-concept mastery, module/topic unlocking, track state, learned toggle
      scoring.py          pure scoring formulas
      lessons.py          hand-written or AI lessons (cached per audience band, regenerate on request)
      auth.py             accounts, sessions (rotation, reuse detection), profile, account deletion
      learners.py         learner profile snapshots on attempts
      attempts.py         abandoning rules shared by assessments and challenges
      assessments.py      generate, grade, abandon, list
      challenges.py       practice: generate per format, record results or AI review, abandon, list
      interviews.py       interview flow and evaluation, history
      mentor.py           language-aware mentor replies
      onboarding.py       chat onboarding: the AI reads the chat into a draft profile
      paths.py            personal learning paths: build, validate, fall back, the stage view
      enrollment.py       the learner's tracks and requested subjects
      activity.py         topics and tracks a learner has started
    schemas/
      api.py              request/response models (the API contract)
      auth.py             accounts, profile and catalog models
    api/
      router.py           mounts all route modules under /api
      error_handlers.py   every error → {"detail", "code"}; technical detail to the log
      serializers.py      internal objects → response models
      routes/             auth, catalog (public), languages, assessments, challenges, interviews, mentor
  migrations/             Alembic environment and versions/ (one file per schema change)
  scripts/
    eval_personas.py      onboarding and path evaluation with the real AI (docs/LEARNING_PATHS.md)
  content/languages/
    javascript/           language.yaml, curriculum.yaml
    python/               language.yaml, curriculum.yaml
  tests/
    conftest.py           temp database, fake content, FakeLLM, signed-in clients (client, new_client, anon_client)
    test_auth.py          accounts, tokens, rotation, rate limits, every route protected, account deletion
    test_profile.py       learner profile API, personalized prompts, lesson bands, attempt snapshots
    test_api.py           endpoint behavior
    test_api_contract.py  response fields, UTC timestamps, input limits, mentor rules
    test_attempt_lifecycle.py  abandoning, failed starts, concurrent requests
    test_ai_replies.py    malformed AI replies are rejected or coerced, never stored broken
    test_ai_client.py     JSON extraction, retries, malformed provider responses, error types
    test_errors.py        friendly detail per error code, 422 handler, retries after a cut-off reply
    test_prompts.py       candidate text is sent as data; wording per track kind and hands-on/conceptual topics
    test_tracks.py        skill tracks, practice formats (query, AI-reviewed tasks), hands-on rules, practice scoring
    test_scoring.py       scoring formulas
    test_scoring_rules.py pass check, removed topics, readiness bands
    test_unlocks.py       module prerequisites and unlock rules
    test_onboarding.py    chat onboarding, profile saving, what reaches the AI
    test_learning_paths.py path building and validation, the track through a path, tracks
    test_migrations.py    migrations match the models; pre-migration databases upgrade
    test_cli.py           internal-user command
    test_content.py       real curriculum: validity, language parity, aligned oop/dsa, skill minimums; no hardcoded tracks
```

### Checks

```bash
cd backend
.venv/bin/ruff format . && .venv/bin/ruff check .
.venv/bin/python -m pytest
```

## Frontend

Documented in [frontend/README.md](../frontend/README.md).

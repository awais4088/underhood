# Underhood

An engineering learning and interview-preparation platform. Every track is a complete course,
added as content rather than code. There are two kinds:

- **Language tracks** (`kind: language`): a programming language, e.g. JavaScript and Python, each
  equally deep, with aligned OOP and DSA sections.
- **Skill tracks** (`kind: skill`): an engineering skill that isn't one language, e.g. DevOps or
  databases.

Each track has:

- **A full curriculum.** In language tracks, modules run from history and fundamentals through internals, async and
  concurrency, ecosystem, frameworks and production, plus aligned **OOP** and **data structures & algorithms** sections
  (the same topics in every language, explained for that language). Skill tracks use their own categories
  (networking, containers, CI/CD, SQL, caching, system design…).
- **Hands-on and conceptual topics.** Hands-on topics (`hands_on: true`) are taught and tested with code, commands
  or configuration and have practice exercises; conceptual topics are explained and tested in plain words, without
  coding.
- **AI lessons** for every topic, generated once and cached. Hand-written lessons override them.
- **Quizzes** with a 90% pass mark. Topics unlock in order: a locked topic (lesson included) opens once the
  previous topic's quiz is passed and its module's prerequisite modules are complete.
- **Practice** on hands-on topics, in the format the track's runner allows: coding challenges that run in the
  browser (JavaScript in a Web Worker, Python in Pyodide), SQL challenges against a real PostgreSQL in the browser
  (PGlite), or hands-on tasks (a Dockerfile, a workflow, commands…) that the AI reviews against a rubric.
- **Mock interviews.** An AI interviewer asks one question at a time, follows up, and ends
  with a scored interview report. You can run them on a single completed topic or several at once,
  by text or voice.
- **A track-aware AI mentor**, which can compare language tracks when you ask it to.
- **Transparent scoring.** Quizzes, interviews and coding ("Practice" in skill tracks) are weighted separately into a track
  score, explained on each track's Progress page, with topic statuses and a "Needs work" list (see [docs/SCORING.md](docs/SCORING.md)).

## Stack

| Part | Technology |
|---|---|
| Backend | FastAPI, SQLAlchemy, PostgreSQL (SQLite without Docker), any OpenAI-compatible LLM API (Gemini, Groq, OpenRouter…) |
| Frontend | React 19, Vite, React Router, TanStack Query, Tailwind CSS v4, shadcn/ui, CodeMirror |
| Code execution | Web Worker (JavaScript), Pyodide (Python), PGlite (PostgreSQL for SQL), all in the browser |
| Infrastructure | Docker Compose, nginx, Makefile |

This is a monorepo:

```
backend/     FastAPI app, track content (content/languages/<id>/, languages and skills), tests
frontend/    React app
docs/        Architecture, scoring rules, adding a track
```

## Quick start (Docker)

Requires Docker (with Compose) and `make`.

```bash
make setup        # creates .env and backend/.env from the examples, with a new JWT_SECRET
                  # then set LLM_API_KEY (and LLM_BASE_URL / LLM_MODEL) in backend/.env
make up           # builds and starts PostgreSQL, the backend and the frontend
```

Then open the app and **create an account**: every learning page needs one (see
[docs/AUTH.md](docs/AUTH.md)). Data created before accounts existed belongs to user 1, so the first
account you create on an existing install inherits it.

| What | URL |
|---|---|
| App | http://localhost:5173 |
| API docs | http://localhost:8001/docs |
| PostgreSQL | localhost:5433 (user, password and database: `underhood`) |

Ports are set in `.env`. Code is mounted into the containers, so backend and frontend changes
reload automatically.

| Command | What it does |
|---|---|
| `make` | List all commands |
| `make up` / `make down` | Start / stop the app (`down` keeps the database) |
| `make logs` / `make logs s=backend` | Follow logs, all services or one |
| `make ps` | Service status and health |
| `make restart s=backend` | Restart one service |
| `make rebuild` | Rebuild images after changing dependencies |
| `make test` / `make lint` / `make format` | Tests, lint checks and formatting, run in the containers |
| `make shell-backend` / `make db-shell` | Shell in the backend, or `psql` in the database |
| `make migration m="what changed"` / `make migrate` | Write a database migration from model changes / apply pending ones |
| `make internal-user email=you@example.com` | Mark a user as internal: full tracks, no personal learning paths (`off=1` to undo) |
| `make prod-up` / `make prod-down` | Production-like stack: built frontend behind nginx on http://localhost:8080 |
| `make db-reset` / `make clean` | Delete all data / remove containers, volumes and images (both ask first) |

### Docker layout

| Service | Development (`compose.yaml`) | Production-like (`compose.prod.yaml`) |
|---|---|---|
| `db` | PostgreSQL 17, data in the `db-data` volume | Same, not exposed to the host |
| `backend` | FastAPI with auto-reload, code mounted | Code baked in, no reload, internal only |
| `frontend` | Vite dev server with hot reload | Static build served by nginx, which proxies `/api` to the backend |

### Backend settings (backend/.env)

| Variable | Default | What it does |
|---|---|---|
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Gemini | The AI provider (see `backend/.env.example`) |
| `JWT_SECRET` | random per run in development | Signs sign-in tokens. Required (32+ characters) when `APP_ENV=production`; changing it signs everyone out |
| `COOKIE_SECURE` | `true` | The refresh cookie is HTTPS-only. `make setup` writes `false` for local http; use `true` behind HTTPS |
| `APP_ENV` | `development` | `production` (set by `compose.prod.yaml`) makes `JWT_SECRET` mandatory |
| `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` | 15, 30 | Token lifetimes |
| `AUTH_RATE_LIMIT_ATTEMPTS`, `AUTH_RATE_LIMIT_WINDOW_SECONDS` | 10, 900 | Sign-in/sign-up attempts per IP and per email |

Learning rules, interview and scoring settings are listed in `backend/.env.example`. After adding a
backend dependency, rebuild the image: `make rebuild s=backend`.

### Database migrations

**Every schema change is a migration** (Alembic, `backend/migrations/versions/`). The backend applies
pending migrations when it starts; a database created before migrations existed is first stamped at the
baseline revision (which matches that schema exactly), then upgraded. To change the schema:

1. Change the models in `backend/app/models/__init__.py`.
2. `make migration m="add x to users"` writes a migration from the difference; review it (renames and
   data changes need a hand edit).
3. Restart the backend (or `make migrate`). `tests/test_migrations.py` fails if the migrations and the
   models drift apart.

Without Docker: `cd backend && .venv/bin/alembic revision --autogenerate -m "..."` and
`.venv/bin/alembic upgrade head` (they use `DATABASE_URL`, or the SQLite file).

## Running without Docker

The backend falls back to a SQLite file (`backend/data/app.db`) when `DATABASE_URL` isn't set.

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env          # set LLM_API_KEY, and JWT_SECRET plus COOKIE_SECURE=false for local http
.venv/bin/uvicorn app.main:app --reload --port 8000

cd frontend
npm install
npm run dev                   # http://localhost:5173, proxies /api to http://localhost:8000
```

If port 8000 is taken, start uvicorn on another port and run the frontend with
`API_PROXY_TARGET=http://localhost:<port> npm run dev`.

## Checks

```bash
make test && make lint        # in Docker
```

Without Docker:

```bash
cd backend  && .venv/bin/python -m pytest && .venv/bin/ruff check . && .venv/bin/ruff format --check .
cd frontend && npm test && npm run lint && npm run format:check && npm run build
```

The backend tests include the curriculum acceptance checks: every language track uses every language
category, the language tracks have comparable breadth (within 15%), the OOP and DSA sections are aligned
across languages, skill tracks meet their own minimum size, every track has both hands-on and conceptual
topics, and there is no track-specific code in `backend/app/`.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, request flow, design decisions
- [docs/SCORING.md](docs/SCORING.md): how scores, mastery and readiness are calculated
- [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md): adding a new track (a language or a skill)
- [docs/AUTH.md](docs/AUTH.md): accounts, sign-in tokens, the learner profile, what reaches the AI
- [docs/LEARNING_PATHS.md](docs/LEARNING_PATHS.md): chat onboarding, chosen tracks, personal learning
  paths, internal users (and how to evaluate them with `backend/scripts/eval_personas.py`)
- [frontend/README.md](frontend/README.md): frontend structure and conventions

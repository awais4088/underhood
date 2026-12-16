# Underhood

An engineering learning and interview-preparation platform. Every programming language is its
own complete, equally deep track: JavaScript and Python today, with more languages added as
content rather than code.

Each track has:

- **A full curriculum.** Modules run from history and fundamentals through internals, async and
  concurrency, ecosystem, frameworks and production, plus aligned **OOP** and **DSA** sections
  (the same topics in every language, explained for that language).
- **AI lessons** for every topic, generated once and cached. Hand-written lessons override them.
- **Assessments** with a 90% pass mark that unlock the next topic.
- **Coding challenges** that run in the browser: JavaScript in a Web Worker, Python in Pyodide.
- **Concept interviews.** An AI interviewer asks one question at a time, follows up, and ends
  with a scored evaluation. You can run them on a single completed concept or several at once,
  by text or voice.
- **A language-aware AI mentor**, which can compare languages when you ask it to.
- **Transparent scoring.** Assessments, interviews and coding are weighted separately, with
  mastery tracking and weak-area detection (see [docs/SCORING.md](docs/SCORING.md)).

## Stack

| Part | Technology |
|---|---|
| Backend | FastAPI, SQLAlchemy, SQLite, any OpenAI-compatible LLM API (Gemini, Groq, OpenRouter…) |
| Frontend | React 19, Vite, React Router, TanStack Query, Tailwind CSS v4, shadcn/ui, CodeMirror |
| Code execution | Web Worker (JavaScript), Pyodide (Python), all in the browser |

This is a monorepo:

```
backend/     FastAPI app, language content (content/languages/<id>/), tests
frontend/    React app
docs/        Architecture, scoring rules, adding a language
```

## Setup

### Backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env          # then set LLM_API_KEY (and LLM_BASE_URL / LLM_MODEL for your provider)
.venv/bin/uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs. The SQLite database is created at `backend/data/app.db` on
first start.

### Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api to http://localhost:8000)
```

> If port 8000 is already taken on your machine, run uvicorn with another `--port` and change
> the proxy target in `frontend/vite.config.js`.

## Checks

```bash
cd backend  && .venv/bin/python -m pytest && .venv/bin/ruff check app tests
cd frontend && npm test && npm run lint && npm run format:check && npm run build
```

The backend tests include the curriculum acceptance checks: every language uses every module
category, the tracks have comparable breadth (within 15%), the OOP and DSA sections are aligned
across languages, and there is no language-specific code in `backend/app/`.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, request flow, design decisions
- [docs/SCORING.md](docs/SCORING.md): how scores, mastery and readiness are calculated
- [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md): adding a new language track
- [frontend/README.md](frontend/README.md): frontend structure and conventions

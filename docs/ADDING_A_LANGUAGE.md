# Adding a track

Tracks are content, not code. The backend loads every folder under
`backend/content/languages/` at startup, and all lessons, assessments, practice,
mentor chats, interviews and scores work for a new track with no code changes.

A track is one of two kinds:

- **A language track** (`kind: language`, the default): a programming language. Language
  tracks are held to the same breadth, use every language category and share aligned
  OOP and DSA sections, so learners can compare them.
- **A skill track** (`kind: skill`): an engineering skill that isn't one language, such as
  DevOps or databases. It picks its own categories, isn't compared with languages, and the
  AI talks about "the track" (tools, commands, configuration) instead of a language. See
  [Adding a skill track](#adding-a-skill-track) after the steps below.

The folder is still called `content/languages/` and the API paths still say `languages` for
every kind of track.

The steps below use Go as the example, with the id `go`.

## 1. Create the folder

```
backend/content/languages/go/
  language.yaml      required
  curriculum.yaml    required
  lessons/           optional hand-written lessons
```

The folder name must equal the `id` in `language.yaml`. A folder without both
required files is skipped, so you can work on a language before it goes live.
Track ids are the first part of app URLs, so `home`, `login`, `signup`, `logout`,
`account`, `api` and `catalog` are reserved (the track won't load).

## 2. Write `language.yaml`

```yaml
id: go
kind: language               # language (default) or skill
name: Go
track_name: Go Engineering
tagline: One line shown on the dashboard card.
description: >-
  A short paragraph about what the track covers.
color: "#00add8"             # accent color for the track

editor:
  mode: go                   # syntax highlighting id on the frontend
  file_extension: .go
  runner: null               # in-browser runner id; null: practice is AI-reviewed tasks (step 5)

ai:
  code_fence: go             # tag for ```go code blocks in AI answers
  expertise: >-
    Who the AI is when teaching this language, e.g. a senior Go engineer who knows
    the runtime, scheduler and garbage collector in depth.
  runtime_context: >-
    The runtime and implementation facts the AI must rely on: how code is compiled
    and run, the memory model, concurrency, garbage collection...
  conventions:
    - Idioms and style the AI should follow.
  never_confuse:
    - Concepts from other languages the AI must not mix in, e.g. "Goroutines are not OS threads."
```

`ai` is added to every AI prompt for this language. It is what keeps the mentor
and the interviewer language-specific, so make it precise.

## 3. Write `curriculum.yaml`

```yaml
modules:
  - id: history-and-design            # unique in this file
    title: History and Design Philosophy
    category: foundations
    description: One or two sentences.
    topics:
      - id: origins                   # unique across the WHOLE file
        title: Origins at Google
        level: beginner               # beginner | intermediate | advanced
        summary: What the learner must understand.
        subtopics:
          - A specific subtopic
          - Another one
        hands_on: false               # true: code, commands or config; see below
```

`category` must be one of the values in `ModuleCategory` (`backend/app/content/schemas.py`).
A language track must use all of the language categories: `foundations`, `language-core`, `oop`,
`dsa`, `internals`, `advanced`, `async-concurrency`, `ecosystem`, `frameworks`, `production`,
`interview-prep`. Skill tracks also have `networking`, `version-control`, `containers`, `ci-cd`,
`cloud`, `sql`, `data-modeling`, `nosql`, `caching`, `scaling` and `system-design`, and use any
subset of all categories. The frontend's sidebar filters are built from the categories a track
uses; give a new category a label in `frontend/src/features/languages/constants.js`.

### Hands-on and conceptual topics

Set `hands_on: true` on a topic that is about writing or reading code, commands or
configuration. Only hands-on topics:

- get practice exercises (the Practice tab); starting one on a conceptual topic is refused,
- get code-based quiz questions (output prediction, debugging) and code in their lesson,
- may include code, commands or configs in interviews.

A conceptual topic (`hands_on: false`, the default) is explained in plain words, with
analogies and examples; its quiz has no code questions, short answers are graded on
understanding rather than exact terms, and interviews ask for explanations, never live coding.

A hands-on topic that the track's runner can't check (e.g. a Redis or nginx config in a
track whose runner executes SQL) sets `practice: review` to get an AI-reviewed task instead:

```yaml
      - id: redis-caching-patterns
        hands_on: true
        practice: review
```

Only `review` can be set per topic; the other formats come from the runner.

Modules and topics are listed in learning order.

### Prerequisites and unlocking

With sequential unlocking (the default):

- A module unlocks when all of its **prerequisite modules** are complete, meaning
  every topic's assessment is passed.
- Inside an unlocked module, topics open one at a time: the first is open, and
  each next topic opens when the previous one's assessment is passed.

Set the prerequisites per module:

```yaml
  # (title, description and topics left out for brevity)
  - id: data-structures
    category: dsa
    prerequisites: [language-basics]   # these modules must be complete first
  - id: algorithms
    category: dsa
    # no prerequisites key: the previous module in the file must be complete
  - id: tooling
    category: ecosystem
    prerequisites: []                  # open from the start
```

Prerequisites must be ids of **earlier** modules in the same file. Listing the
module itself, a later module or an unknown id stops the backend at startup with
an error that names the module. Because prerequisites can only point backwards,
cycles are impossible.

### OOP and DSA sections are aligned across languages

Modules with category `oop` or `dsa` must have the **same module ids and the same
topic ids, in the same order**, in every language track (skill tracks are not aligned). This lets a learner compare,
for example, hash maps or inheritance across languages topic by topic. Titles,
summaries and subtopics can differ, and should be written for the language.

So when adding a language, copy the `oop` and `dsa` module and topic ids from an
existing `curriculum.yaml`, then write language-specific content for them.

The AI writes lessons and questions from these titles, summaries and subtopics,
so be specific: name the real mechanisms, APIs and terms.

Topic ids are stored in the database. Renaming an id later disconnects the
progress saved under the old one.

## 4. Optional: hand-written lessons

Put Markdown at `lessons/<topic-id>.md`, e.g. `lessons/origins.md`. It replaces
the AI-generated lesson for that topic.

## 5. Practice: the runner decides the format

`editor.runner` decides what practice on hands-on topics looks like:

| `editor.runner` | Practice | Checked by |
|---|---|---|
| `javascript`, `python` (any function runner) | Implement a function | Tests run in the browser |
| `sql` (listed in `QUERY_RUNNERS`) | Write SQL against a seeded PostgreSQL database | Tests run in the browser (PGlite) |
| `null` | A hands-on task: a Dockerfile, a workflow, commands, a policy… | The AI, against a hidden rubric |

To add a function runner, register it on the frontend under the id you put in
`editor.runner` (see `frontend/src/runtimes/`). It receives the user's code, the
function name and the tests (`{ args: [...], expected: ... }` as plain JSON), calls the
function with each `args`, and compares the result to `expected` by deep equality.
A runner with a different contract (like the SQL one) also needs backend support: a
practice format, its prompt and payload validation (see `PracticeFormat` and
`QUERY_RUNNERS` in `backend/app/content/schemas.py`).

`editor.mode` picks syntax highlighting (`javascript`, `python`, `sql`, `yaml`,
`shell`, `dockerfile`, `nginx`, `json`, `toml`, `ini`; see
`frontend/src/components/common/editorLanguages.js`). AI-reviewed tasks can ask for
another syntax per task (e.g. a YAML workflow in a track whose mode is `shell`).

## 6. Check parity

```bash
cd backend
.venv/bin/python -m pytest tests/test_content.py
```

The tests check that every track loads, teaches all 3 levels and has both hands-on and
conceptual topics. Among language tracks, they also check that every language:

- has at least 20 modules and 100 topics,
- uses every language category,
- has module, topic and subtopic counts within 15% of every other language,
- has the same `oop` and `dsa` module and topic ids, in the same order, as every
  other language.

Skill tracks need at least 8 modules and 40 topics and are not compared with others.

They also check that no backend code branches on a specific track name.
Restart the backend and the new track appears on the dashboard.

## Adding a skill track

The same steps, with these differences:

```yaml
id: devops
kind: skill
name: DevOps
track_name: Deployment & DevOps
editor:
  mode: yaml                 # the most common syntax of answers; tasks can ask for others
  file_extension: .txt
  runner: null               # AI-reviewed tasks; `sql` for SQL challenges in the browser
ai:
  code_fence: bash           # default fence for examples
  expertise: ...
  runtime_context: ...       # the facts the AI relies on (tools, versions, platforms)
  never_confuse: [...]       # tools or concepts the AI must not mix up
```

- Pick the categories that fit (any of `ModuleCategory`); there is no aligned section.
- Mark hands-on topics with `hands_on: true`, and use `practice: review` on hands-on
  topics the runner can't check.
- The mentor's "compare with another language" and the "same topic in another
  language" links are not shown for skill tracks.
- In the app, skill tracks are listed under **Skills**, and their coding category is
  called **Practice**.

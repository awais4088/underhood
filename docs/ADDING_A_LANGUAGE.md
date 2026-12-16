# Adding a language

Languages are content, not code. The backend loads every folder under
`backend/content/languages/` at startup, and all lessons, assessments, challenges,
mentor chats, interviews and scores work for a new language with no code changes.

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

## 2. Write `language.yaml`

```yaml
id: go
name: Go
track_name: Go Engineering
tagline: One line shown on the dashboard card.
description: >-
  A short paragraph about what the track covers.
color: "#00add8"             # accent color for the track

editor:
  mode: go                   # syntax highlighting id on the frontend
  file_extension: .go
  runner: null               # in-browser runner id; null until one exists (step 5)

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
```

`category` must be one of: `foundations`, `language-core`, `oop`, `dsa`,
`internals`, `advanced`, `async-concurrency`, `ecosystem`, `frameworks`,
`production`, `interview-prep`. Every language must use all of them.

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
topic ids, in the same order**, in every language. This lets a learner compare,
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

## 5. Optional: running code in the browser

Without a runner, the code editor still works with syntax highlighting, but code
can't be run and coding challenges can't be checked. To add one, register a
runner on the frontend under the id you put in `editor.runner`. See the runtimes
folder in `frontend/src/` for the JavaScript and Python runners.

A runner receives the user's code, the function name and the tests
(`{ args: [...], expected: ... }` as plain JSON), calls the function with each
`args`, and compares the result to `expected` by deep equality.

## 6. Check parity

```bash
cd backend
.venv/bin/python -m pytest tests/test_content.py
```

The tests check that every language:

- loads without errors,
- has at least 20 modules and 100 topics,
- uses every category and all 3 levels,
- has module, topic and subtopic counts within 15% of every other language,
- has the same `oop` and `dsa` module and topic ids, in the same order, as every
  other language.

They also check that no backend code branches on a specific language name.
Restart the backend and the new track appears on the dashboard.

# Frontend

React 19 + Vite, plain JavaScript (JSX). Server data through TanStack React Query, styling with
Tailwind CSS v4 and shadcn/ui, routing with React Router.

```bash
npm install
npm run dev           # http://localhost:5173, proxies /api to API_PROXY_TARGET (default http://localhost:8000)
npm run build
npm run lint          # ESLint (flat config, react-hooks, react-refresh)
npm test              # Vitest unit tests (npm run test:watch to re-run on changes)
npm run format        # Prettier (printWidth 110, single quotes)
npm run format:check
```

## Structure

```
src/
  app/                  App.jsx, router.jsx (every route), providers.jsx, ThemeProvider.jsx
  components/
    ui/                 shadcn/ui primitives, as generated (don't edit by hand; re-add with the CLI).
                        After `npx shadcn@latest add`, check imports use `@/lib/utils` (the CLI has
                        written `from "cn"` and added a `cn` npm package; revert that)
    brand/              Logo (mark + wordmark) and LogoMark; artwork matches public/favicon.svg; brandClasses
                        (the brand-accent primary button and selected states of the public pages)
    layout/             AppLayout (dashboard + 404), AppHeader (logo, switcher, help, theme), LanguageSwitcher,
                        ThemeToggle, PageHeader (breadcrumbs), NotFoundPage, RouteErrorPage (a page that failed
                        to load or render)
    common/             Reusable pieces: QueryState (404 → NotFoundPage via `notFound`), ErrorBanner (friendly
                        title, text and action per error code, from lib/errors), AiNotConfiguredBanner (and its
                        one-line AiNotConfiguredNotice for Home), LoadingState + AiWorkingNotice,
                        ScoreBadge, StatusBadge, AttemptStatusBadge, ScoreMeter, Sparkline, Markdown,
                        CodeSnippet, CodeEditor, CharacterCount; tones.js (badge/text classes per tone)
  features/
    marketing/          Public landing page at "/" (hero, how it works, tracks from GET /api/catalog, features,
                        early access, FAQ) and the public nav and footer
    auth/               Accounts (docs/AUTH.md): AuthProvider (session restore, token in memory), route guards
                        (RequireAuth, RequireOnboarded, PublicOnly), sign-in and sign-up pages, user menu,
                        last-page tracking, delete-account dialog
    profile/            Learning profile (docs/LEARNING_PATHS.md): the onboarding chat at /onboarding (chatReducer in
                        utils.js; the AI may ask questions, then "Here's what I understood" with level/goal/focus chips
                        and the chosen tracks, the optional "How did you hear about us?", then "Building your profile"),
                        the choice cards (OnboardingFlow) as its fallback when the AI can't read it, and the Settings form
                        (the learner's own words, re-read by the AI on save)
    paths/              Personal learning paths: LearningPathGate (opening a track builds the learner's path first,
                        "Building your learning path"), the overview's path card with its stages, and the "not on your
                        path" topic state. Internal users (`is_internal`) and `kind: full` keep the full track
    settings/           Settings page (/settings): learning profile, the learner's tracks (remove / add), account, danger zone
    legal/              Terms of Service and Privacy Policy (/terms, /privacy); all wording in content.js
    languages/          Home (/home: hero with greeting and real progress or a first-track CTA, featured "Continue where
                        you left off" with the topic's steps, HomeTrackCard grid grouped Languages / Skills by `kind`, "Add a
                        track"), track overview, TrackLayout (accent, enrollment check, path gate) and TrackShell (sidebar,
                        mentor), track sidebar with the curriculum tree, module grid. Learners see the tracks they chose
                        (`enrolled`, `useEnrolledTracks`); a track not on their list shows "Add this track"
    topics/             Topic page: TopicPath (Read → Quiz → Practice → Interview, one primary action), tabs in
                        the same order, lesson reader (sections + "On this page"), TopicLockedState, ReadToggle,
                        links to the same topic in other tracks
    assessments/        Quizzes (API name: assessments): topic quiz panel, quiz page with local drafts and a
                        sticky submit bar, results with a next step
    challenges/         Practice: one workspace per format (function or SQL challenges run in the browser, AI-reviewed
                        tasks), test results and SQL result tables, the AI review, history, drafts and test runs
    interviews/         Interviews page (topic picker, history), interview session, interview report
    mentor/             Track-aware AI mentor (comparisons only between language tracks): floating launcher, slide-over chat, "Ask mentor" on
                        selected lesson text
    evaluation/         Track score (summary + "How is this calculated?"), Progress page, Needs attention list,
                        topic status badges and icons
    onboarding/         "How Underhood works": a compact strip on Home until dismissed (HowItWorksStrip), and the full
                        guide in a sheet from the header help button
    system/             Backend health: useAiStatus, AiStatusBanner, AiButton (disabled with a reason when the
                        AI isn't set up)
  runtimes/             In-browser runners (registry.js + one worker per runner: JavaScript, Python, SQL via PGlite)
  hooks/                Generic hooks only: useLocalStorage, useMutationStatus, useSpeechRecognition, useSpeechSynthesis,
                        use-mobile (useIsMobile, named as the shadcn sidebar imports it)
  lib/                  apiClient, errors (error code → title, text, action), apiPaths, queryClient, queryKeys, routes, storage, format, constants
                        (shared enums such as ATTEMPT_STATUS), color + trackTheme (accent contrast), utils (cn)
```

Each feature folder has the same shape. Files a feature doesn't need are left out; nothing else goes
at the top level of a feature folder.

| File           | Contains                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `api.js`       | Endpoint functions for the feature. The only place that builds request URLs and bodies.         |
| `hooks.js`     | React Query hooks (the only way components get or change server data), then client-state hooks. |
| `constants.js` | Labels, enums and limits in `UPPER_SNAKE_CASE`.                                                 |
| `store.js`     | Optional. Client state kept outside React for the session (mentor conversations, last runs).    |
| `utils.js`     | Optional. Pure helpers with no React (`filterCurriculum`, `splitLessonSections`), unit-tested.  |
| `content.js`   | Optional. Long copy kept in one place (landing page features and FAQ, the legal documents).     |
| `components/`  | Feature components, one main component per PascalCase file.                                     |
| `pages/`       | Route components. Thin: they read params, call hooks and compose components.                    |

Client-state hooks sit below a `client state` divider in `hooks.js`: `useTestRunner` and `useChallengeCode`
(challenges), `useQuizAnswers` (assessments), `useReadQuestionsAloud` (interviews), `useActiveSection` and
`useTopicTab` (topics), `useMentorConversation`,
`useMentorDraft` (mentor). React contexts shared across a feature live there too, with their hook
(`CurriculumTreeContext` + `useCurriculumTree`, `MentorContext` + `useMentor`); the provider component that
fills them sits in `components/`.

Values used by several features live in `src/lib` (`ATTEMPT_STATUS` in `lib/constants.js`) and shared UI in
`components/common` (`AttemptStatusBadge`, the tone maps in `tones.js`) instead of being repeated per feature.

## Conventions

- **Data flow:** page → feature hook (`useTopic`) → `useQuery` → `topicsApi.get` → `apiClient` → FastAPI.
  Components never call `fetch` or the `api.js` functions directly.
- **Naming:** hooks are `use<Thing>`; mutation hooks are named by intent (`useStartAssessment`,
  `useSubmitAssessment`, `useAbandonInterview`). No abbreviations (`assessment`, `topicId`, `interview`).
- **snake_case vs camelCase:** response data is used as the backend sends it (snake_case fields such as
  `topic_id`, `assessment_passed`), with no mapping layer. Function arguments are camelCase; the `api.js`
  files convert them into snake_case request bodies and query params.
- **Query keys:** all keys live in `src/lib/queryKeys.js`. Everything that depends on progress sits
  under `['languages', ...]`, so any graded action (assessment, challenge, interview, marking a topic
  learned) invalidates `['languages']` and every progress view refreshes. Lessons live under `['lessons', ...]`
  because they don't change with progress.
- **URLs:** build paths with `routes` from `src/lib/routes.js`, never by hand, including query strings
  (`routes.topic(languageId, topicId, { tab })`).
- **Record pages:** ids from the URL go through `parseRecordId`; a non-integer id renders `NotFoundPage`, and a
  record from another track redirects (`<Navigate replace>`) to the same page under its own `language_id`.
- **Statuses and scores:** assessments, challenges and interviews share `ATTEMPT_STATUS`
  (`in_progress`, `completed`, `abandoned`). Color a score against the relevant threshold from the track
  payload (`<ScoreBadge goodScore={language.pass_threshold}>`, `interview_ready_threshold`), never a
  hard-coded number, so a failed attempt is never shown in green.
- **Text limits:** fields with a backend length limit set `maxLength` from a constant and show a
  `CharacterCount`. A message or answer the server rejects stays in (or goes back to) the input.
- **Lists of AI-generated text** use the index as key: the items can repeat.
- **Icons** are decorative (`aria-hidden`); when an icon carries meaning, add `sr-only` text next to it
  instead of an `aria-label` on the svg.
- **Size:** keep components under ~150 lines; split into smaller components instead.
- **Status labels** come from `features/evaluation/constants.js` (`MASTERY_STATUS_LABELS`, the plain-language
  `MASTERY_STATUS_DESCRIPTIONS` shown in tooltips, and `MASTERY_STATUS_STYLES` for icon + tone), so the sidebar,
  topic page and overview name and explain statuses the same way. Use `topicDisplayStatus(topic)`
  (`evaluation/utils.js`), which adds the frontend-only "Locked" state for `!unlocked`.
- **Words:** API field names stay as they are (`assessment`, `learned`, `abandoned`, `provisional`); the UI
  uses the glossary below. Map values to words in a `constants.js` label map, never inline.
- **AI actions:** every button that starts an AI call is an `AiButton` (`features/system`). It is disabled with
  an explanation when `GET /api/health` says the AI isn't configured (`useAiStatus`; an unknown status counts
  as ready). Show waits with `AiWorkingNotice` (elapsed seconds, "still working" after 20 s).
- **Shared mutation state:** when several buttons start the same thing (a quiz, an interview), give the mutation a
  `mutationKey` from `queryKeys` and read its pending state and error with `useMutationStatus(key)`, so one
  notice and one error show however it was started (`QuizStartStatus`, `InterviewStartStatus`).
- **Quiz drafts:** answers of a quiz in progress are saved to localStorage per attempt (`quiz-draft:<id>`,
  `lib/storage.js`) on every change and cleared after a graded submit.
- **Locked topics are fully locked:** topics unlock in order (pass the previous topic's quiz; a module opens when
  its prerequisite modules are complete). A locked topic has no lesson, "Mark as read", quiz, practice or interview
  (the backend returns 403 `locked`). Its page keeps the header and shows `TopicLockedState` instead of the topic
  path and tabs: "Complete “X” to unlock it." (`findUnlockBlocker` + `unlockMessage`) and one "Go to “X”" button.
  Never fetch the lesson of a locked topic (`useLesson(…, { isUnlocked })`): fetching one can start an AI call.
  Locked topics in the curriculum and module cards are muted with a lock and still link to the topic page. The
  mentor stays available on every topic.

### Error messages

Every error the learner sees follows the same rules:

- **Plain words.** Say what happened in the learner's terms and exactly one thing to do next ("Try again",
  "Reload the page", "Shorten it to 1,000 characters or fewer"). No status codes, no "model", "output limit",
  "payload", "JSON" or "provider". The only exception is the AI setup message, which names `backend/.env`
  because only the developer running the app sees it.
- **No blame, and short:** a title of about six words at most, and one or two sentences.
- **One place for the words.** `lib/errors.js` maps the backend's `code` (listed in
  [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md#errors)) to a title and an action, and keeps the server's
  `detail` as the text: the backend writes it for the learner. A response without a code (a proxy error, a
  network failure) gets generic friendly words; raw exception text and status codes are never shown.
  `ApiError.message` is always the friendly text. Add a new code to `KNOWN_ERRORS` (and its test).
- **Show errors with `ErrorBanner`** (or `QueryState` for queries). Pass `title` for the failed action
  ("Couldn't start the quiz"); AI and connection failures replace it with their own. Pass `onRetry` where a
  retry makes sense: the banner shows "Try again" only for failures worth retrying, "Reload page" for a
  conflict and "Go back" for something missing. Small inline errors use `errorMessage(error)`. A message the app
  writes itself is passed as a plain object (`{ message }`) and shown as is.
- **Technical detail goes to logs**: the backend logs AI failures with the provider's reply; the frontend logs
  runner failures and page crashes to the console.
- **The learner's code is not an app error.** A syntax error, a failing test or a run timeout is the
  program's output and stays in the test results. Only a runner failure (Python or PostgreSQL couldn't load,
  the runner stopped) is an app error: runners reject with a `RunnerError` whose message is written for the
  learner.
- A page that fails to load or render shows `RouteErrorPage` (reload or go home), never React Router's default
  error screen.

### UI guidelines

1. **One primary button per view.** On topic pages it belongs to `TopicPath`; everything else is
   `outline`/`ghost`. Track-colored (`bg-track`) buttons only for Start/Continue on Home and the overview.
2. **Badges are for status, not metadata.** Module and level go in the breadcrumb or a muted text line. At most
   one status badge per row. Don't render a badge for a missing score (`ScoreBadge` renders nothing unless
   `showEmpty`).
3. **Status = icon + label.** Tones live in `components/common/tones.js`: `neutral`, `info`, `success` (a
   subtle green for passed and done), `caution` (close to the mark: a dashed outline in the track color) and
   `attention` (well below the mark or not passed: a filled track tint). **Learning outcomes are never red**:
   a failed quiz, a low score, a wrong answer, a failing test or a "Keep practicing" verdict use `caution` /
   `attention` (or `ATTENTION_BOX_CLASSES` / `ATTENTION_ICON_CLASSES` for boxes and icons), told apart by icon
   and wording. **Nothing is red.** Inside a track the whole UI takes the track's color (`lib/trackTheme.js`
   sets `--primary`, `--ring`, `--accent`, `--muted`, `--sidebar-*` and `--destructive` from it), so even system
   errors (`ErrorBanner`, a failed save, an over-limit `CharacterCount`) use the track color with an alert icon;
   outside a track they use the neutral foreground. Toasts are neutral (no `richColors`). **The one exception:** a form field the user must fix (sign-up, sign-in, the delete-account password) turns red (`field-error` token, `FIELD_ERROR_CLASSES` in `features/auth/components/FieldError.jsx`) and shakes on each failed submit (`hooks/useShake.js`, skipped with reduced motion). Track-colored text always uses `text-track-ink`, which keeps 4.5:1 contrast
   in both themes, even for yellow (JavaScript) or orange tracks. Amber (`warning`) is only for the AI
   setup notice.
4. **Cards** hold one idea with a title and at most one action. Hide empty widgets.
5. **Widths:** reading column `max-w-[72ch]`; forms and quizzes `max-w-3xl`/`max-w-4xl`; tables scroll inside
   their card (`overflow-x-auto`). No page may scroll sideways at 390px.
6. **Spacing:** page sections `space-y-8`, inside cards `space-y-4`, inside rows `gap-2`.
7. **Large numbers** only for a real score, never for "No data yet" or 0. A score just under a threshold shows
   one decimal (`formatScoreAgainst`: 89.96 → "89.9%", never a rounded "90%" that failed).

### Glossary

One word per idea in all UI copy:

| Use                                    | Not                                    | Meaning                                                                                                                              |
| -------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Track**                              | language, roadmap                      | A complete course: a programming language (Languages) or a skill (Skills)                                                            |
| **Module**                             | section                                | A group of topics                                                                                                                    |
| **Topic**                              | concept                                | One lesson with its quiz, practice and interviews                                                                                    |
| **Quiz**                               | assessment, test                       | Score 90% or more (`pass_threshold`) to complete the topic                                                                           |
| **Complete**                           | passed, completed                      | The topic's quiz is passed                                                                                                           |
| **Read**                               | learned                                | The learner marked the lesson as read                                                                                                |
| **Practice** / **Coding**              | coding performance                     | Exercises on hands-on topics; the score category is "Coding" in language tracks, "Practice" in skill tracks (`categoryLabels(kind)`) |
| **Hands-on** / **conceptual** topic    | —                                      | Hands-on topics have practice and code questions; conceptual ones don't                                                              |
| **Interview**, **Interview report**    | evaluation                             | A mock interview and its result                                                                                                      |
| **Track score**                        | overall evaluation                     | Quizzes 35%, interviews 35%, coding/practice 30% (weights from the API)                                                              |
| **Early estimate**                     | provisional                            | Based on little data so far; settles as you do more                                                                                  |
| **Interview-ready**                    | —                                      | Quiz passed and latest interview score ≥ `interview_ready_threshold`                                                                 |
| **Strong / Close / Keep practicing**   | Ready / Almost ready / Not ready       | Verdict on one interview                                                                                                             |
| **Needs work**, **Ready to interview** | needs improvement, awaiting interviews | Lists on the overview and Progress page                                                                                              |
| **Stopped**                            | abandoned                              | Left or replaced before it was finished; doesn't count                                                                               |

## Accounts and routes

The contract is [docs/AUTH.md](../docs/AUTH.md). Routes (`app/router.jsx`):

| Path                                     | Who                                                    |
| ---------------------------------------- | ------------------------------------------------------ |
| `/`, `/terms`, `/privacy`                | Everyone (landing nav shows "Open app" when signed in) |
| `/login`, `/signup`                      | Signed out (`PublicOnly`; signed in goes on)           |
| `/onboarding`                            | Signed in (`RequireAuth`)                              |
| `/home`, `/settings`, `/:languageId/...` | Signed in with a learning profile (`RequireOnboarded`) |

- **Session:** `AuthProvider` restores the session with `POST /api/auth/refresh` on load (a splash shows meanwhile)
  and keeps the access token in memory (`lib/authSession.js`, never localStorage). `apiClient` sends it as a Bearer
  token; on `401 token_expired` it refreshes once (one refresh in flight, shared by every request and the restore,
  because refresh tokens rotate) and retries. Any other session 401 signs out locally and the guards send the
  learner to `/login?next=<page>`. Requests with `{ authenticate: false }` (sign-in, sign-up, catalog) never do.
- **Where to go** (`afterAuthPath` in `auth/utils.js`, unit-tested): sign-up goes to `/onboarding`, then `/home`.
  Sign-in goes to `next` (only an internal app path: `safeNextPath`), else the server's `last_path`, else this
  browser's last page, else `/home`; through `/onboarding?next=…` first when the profile is missing. The form only
  starts the session; `PublicOnly` performs the redirect (`redirectTo`), so there is one place for it. Signing out
  on purpose (user menu, deleted account) goes to `/` (`signedOutTo`).
- **Last page:** while signed in, every route change is saved to localStorage per user (`last-path:<id>`, and
  `last-track-path:<id>` for "Continue where you left off") and, debounced 1.5 s, to `PUT /api/auth/me/last-path`
  (`createLastPathSaver`); it is flushed with `keepalive` when the tab is hidden or closed, and before signing out.
- **Forms:** field errors show from the first submit attempt (not on blur: a message appearing as focus leaves a
  field shifts the layout under the pointer). Server errors use `ErrorBanner` with the auth codes in `lib/errors.js`.
- **Learning profile:** the learner's own words (`about`), goal, experience and focus go to the AI; "how you heard
  about us" doesn't, so that question never says it does. Onboarding is a chat (`POST /api/auth/me/onboarding/interpret`);
  any AI failure there switches to the choice cards, so onboarding never blocks. Settings edits the same fields
  (`ProfileSettingsForm`, `useProfileSettingsForm`) and asks before leaving with unsaved changes.
- **Personal paths:** a learner's track view has the path's stages as its `modules` and a `path` object; the UI calls
  them stages (`unitLabels`), hides the category filter and shows the path card instead of the module grid.
- **Public pages** use the brand accent (`--brand`, `--brand-ink`, `--brand-deep` in `index.css`, from the
  logo's cursor) and the tracks' colors from the catalog as decoration. No social proof is shown that we can't back.
  Motion uses `motion-safe:` only.

## Track layout

Every `/:languageId/...` route renders inside `TrackLayout` (`features/languages/components`):

- **App header** (full width) with the sidebar toggle. Dashboard and 404 pages use `AppLayout` instead.
- **Track sidebar** (shadcn `sidebar`): the track switcher and progress, Overview / Interviews / Progress, and the
  curriculum tree (modules → topics with status icons, search, and category filters built from the categories the
  track uses: `categoryFilters(modules)`, labels in `MODULE_CATEGORY_LABELS`, shared groups such as "Core" in
  `CATEGORY_FILTER_GROUPS`). The
  current topic's module opens and scrolls into view. On desktop it collapses (toggle or Ctrl/Cmd+B; remembered
  in localStorage under `track-sidebar-open`); below `md` it is an off-canvas sheet. Pages can open a module in it
  with `useCurriculumTree().revealModule(moduleId)` (module cards, locked topics, the topic breadcrumb).
- **Mentor** (`MentorProvider`): a floating "Ask mentor" button (bottom right; React Query Devtools, when enabled with
  `VITE_QUERY_DEVTOOLS=true`, sit bottom left), "/" outside text fields or Ctrl/Cmd+J, and a right-side sheet (lazy-loaded). The conversation and
  unsent draft are kept per language + topic in `mentor/store.js` (topic-less on overview and interview pages);
  replies and failures are written to the store by the mutation, so they survive closing the sheet or
  navigating. `useMentor().askAbout(text)` opens it with the text quoted (used by `SelectionAskMentor`).
- The accent variables are set on the layout and on `<body>`, so portals (sheets, menus, tooltips) get them too.

The topic page keeps a compact header and a sticky tab bar. `LessonReader` splits the lesson at its `##`
headings (`splitLessonSections`, text before the first one is "Introduction") and shows one section at a time
or the whole lesson ("Show all", scroll-spy); the mode is remembered under `lesson-reading-mode`. The active tab
is in the URL (`?tab=lesson|quiz|practice|interview`, `useTopicTab`; the old `assessment` value still works).
Above the tabs, `TopicPath` shows the steps (Read, Quiz, Practice, Interview; conceptual topics have no Practice
step or tab, `hasPractice(concept)`) and exactly one primary action for the topic's state
(`topicNextStep` in `topics/utils.js`, unit-tested). When the quiz is locked, `QuizLockedNote` names what
blocks it with `findUnlockBlocker` (prerequisite modules, or the earlier topic of the same module).

The **Progress** page (`/:languageId/progress`) holds the full track score: a plain-language summary
(`summarizeEvaluation`), the "How is this calculated?" table (category, your score, counts for, points, topics;
the method in a collapsed Details), Needs attention and interview score trends per topic (from each interview's
`topic_scores`). The overview shows only the summary with a link here.

## Tracks are data, not code

Nothing in the UI is written for a specific track. Tracks come from `GET /api/languages`:

- `kind` is `language` or `skill`: lists and switchers group by it (`groupTracksByKind`), the coding category is
  named by it (`categoryLabels`), and only language tracks offer comparisons (`comparisonTargets`). Never test a
  track id.
- `practice_format` (track) and `concept.practice_format` (topic) say what practice looks like: `function`,
  `query` or `review` (`features/challenges/constants.js`); a challenge's own `format` picks its workspace.

- Routes are `/:languageId/...`; every language gets the same pages.
- Each track's accent color comes from the language's `color`. `TrackLayout` (and `LanguageCard` on the
  dashboard) set CSS variables from it with `trackThemeStyle(color, theme)` (`lib/trackTheme.js`), so any color
  stays readable:
  - `--track`: the color itself, for backgrounds, borders and bars (`bg-track`, `border-track`, `bg-track/10`).
  - `--track-foreground`: near-black or white, whichever contrasts more with the color (WCAG relative
    luminance), for text on a `bg-track` fill (`text-track-foreground`).
  - `--track-ink`: the color darkened (light theme) or lightened (dark theme) to at least 4.5:1 against the
    card background, for track-colored text and icons (`text-track-ink`). Don't use `text-track` for text.
- The code editor picks syntax highlighting from `editor.mode` (`components/common/editorLanguages.js`), and code
  runs with the runner named by `editor.runner` (`runtimes/registry.js`). An unknown mode falls back to a
  plain-text editor, and an unknown runner shows "Running code isn't available for this track yet". AI-reviewed tasks may name their own
  syntax (`answer_syntax`, e.g. `dockerfile`), used when the editor knows it.

To add a track with code execution: add its content folder in the backend, then (optionally) a CodeMirror
loader in `editorLanguages.js` and a worker plus registry entry in `runtimes/`.

## Code runners

`runtimes/registry.js` maps a runner id to a runner with one interface:

```js
run({ code, onStatus, ...request }); // -> { results: [{ passed, actual, expected, error }], stdout, error }
```

`request` comes from `runRequest(spec)` (`features/challenges/utils.js`): `{ functionName, tests }` for function
challenges, `{ setup, tests, ordered }` for SQL challenges.

`onStatus(text)` reports progress ("Loading the Python runtime…"). Problems with the learner's code (syntax
errors, a run timeout) come back in `error`; a rejected promise means the runner itself failed, e.g. the runtime
couldn't be downloaded. Each request to a worker carries a `crypto.randomUUID()` id and replies with any other
id are ignored (`runtimes/workerRequest.js`).

- **javascript:** a new module Web Worker per run. It captures `console.log/info/warn/error/debug/table/dir`
  (formatting `undefined`, errors, functions, Maps, Sets, symbols and bigints readably), calls the function with
  each test's args and deep-compares the JSON value. The pure helpers live in `runtimes/javascriptValues.js`.
  The worker is terminated after 5 seconds.
- **python:** a classic Web Worker that loads Pyodide from jsDelivr once. The URL is built from
  `PYODIDE_VERSION` in `runtimes/constants.js` and sent in the worker's load message. Results are compared
  after a JSON round trip with a recursive equality where `1 == 1.0` but `True != 1` and `None` only equals
  `None`. A load that fails or times out shows "Couldn't load Python to run your code. Check your internet connection…"; a run
  that times out (e.g. an infinite loop) replaces the worker.

- **sql:** a module Web Worker running PGlite (PostgreSQL compiled to WebAssembly) from the npm package, so it works
  offline; Vite excludes it from dependency pre-bundling and builds workers as ES modules (`vite.config.js`) so its
  `.wasm`/`.data` files load. The first run starts PostgreSQL (~15 MB, cached by the browser); every run then uses a
  fresh in-memory database: the challenge's `setup_sql` runs once, and each test runs in a transaction that is
  rolled back (its own `setup_sql`, the learner's SQL, then `check_sql` if given). Rows are compared by
  `compareQueryResult` (`runtimes/sqlResults.js`): any order unless the challenge is `ordered`, numbers by value
  (`12.50` equals `12.5`), dates as PostgreSQL prints them, column names ignored. A run is stopped after 20 s.

Code runs in the learner's browser, so **challenge scores are self-reported**: the frontend submits the number
of tests that passed, and the backend can't verify it. That is fine for self-study, but these scores must not be
treated as proof of skill. AI-reviewed tasks (`review`) are different: the answer is sent to the backend and the
AI scores it against a hidden rubric, so that score is server-graded.

## Tests

Vitest with jsdom and Testing Library (`npm test`). Tests sit next to the code as `*.test.js(x)` and focus on
pure logic: score tones and formatting near thresholds (`ScoreBadge`, `lib/format`), routes, color contrast, the
JavaScript runner's comparison and console formatting, the SQL runner's result comparison
(`runtimes/sqlResults`), practice-format selection (`challenges/utils`), category filters and track grouping, lesson sections, unlock blockers and the topic path state
table (`topics/utils`), curriculum filtering, grouping and unlock hints (`languages/utils`), track score summaries
and status (`evaluation/utils`), error titles, text and actions per code (`lib/errors`), quiz review order (`assessments/utils`), per-topic interview scores
(`interviews/utils`), mentor quoting (`mentor/utils`), safe `next` paths, redirect targets and the last-page saver
(`auth/utils`), the route guards and the sign-up terms checkbox (`auth/components`), token refresh in the API
client (`lib/apiClient`, mocked fetch), the learning profile, the onboarding chat's state machine and "Building your
profile" steps (`profile/utils`), the path gate states and stage wording (`paths/utils`) and enrollment
(`languages/utils`).

## Theme

Light and dark mode use shadcn's CSS variables in `src/index.css` and the `dark` class on `<html>`. The choice
is saved in localStorage (`ThemeToggle`); `index.html` applies it before the first paint.

## Brand

The logo is a "U" with its hood lifted and a cursor inside: the code under the hood.

- `public/favicon.svg` is the source artwork. `favicon-32.png`, `apple-touch-icon.png` (180px) and
  `icon-512.png` are rendered from it.
- `src/components/brand/LogoMark.jsx` draws the same artwork inline; keep it in sync with the SVG.
- The app name lives in one place: `APP_NAME` in `src/lib/constants.js`.

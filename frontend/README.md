# Frontend

React 19 + Vite, plain JavaScript (JSX). Server data through TanStack React Query, styling with
Tailwind CSS v4 and shadcn/ui, routing with React Router.

```bash
npm install
npm run dev           # http://localhost:5173, proxies /api to the backend on :8000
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
    brand/              Logo (mark + wordmark) and LogoMark; artwork matches public/favicon.svg
    layout/             AppLayout (dashboard + 404), AppHeader, LanguageSwitcher, ThemeToggle, PageHeader,
                        NotFoundPage
    common/             Reusable pieces: QueryState, ErrorBanner, AiNotConfiguredBanner, LoadingState,
                        ScoreBadge, StatusBadge, AttemptStatusBadge, ScoreMeter, Sparkline, Markdown,
                        CodeSnippet, CodeEditor, CharacterCount; tones.js (badge/text classes per tone)
  features/
    languages/          Dashboard, track overview, TrackLayout (accent, sidebar, mentor), track sidebar with
                        the curriculum tree, module grid
    topics/             Topic page, sticky tabs, lesson reader (sections + "On this page"), locked notice,
                        links to the same topic in other tracks
    assessments/        Topic assessment panel, assessment page, results
    challenges/         Coding practice: workspace, test results, history, drafts and test runs
    interviews/         Interview Center, interview session, evaluation report
    mentor/             Language-aware AI mentor: floating launcher, slide-over chat, "Ask mentor" on
                        selected lesson text
    evaluation/         Language evaluation panel, readiness, mastery badges and icons
  runtimes/             In-browser code runners (registry.js + one worker per language)
  hooks/                Generic hooks only: useLocalStorage, useSpeechRecognition, useSpeechSynthesis,
                        use-mobile (useIsMobile, named as the shadcn sidebar imports it)
  lib/                  apiClient, apiPaths, queryClient, queryKeys, routes, storage, format, constants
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
| `components/`  | Feature components, one main component per PascalCase file.                                     |
| `pages/`       | Route components. Thin: they read params, call hooks and compose components.                    |

Client-state hooks sit below a `client state` divider in `hooks.js`: `useTestRunner` and `useChallengeCode`
(challenges), `useReadQuestionsAloud` (interviews), `useActiveSection` (topics), `useMentorConversation`,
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
  (`in_progress`, `completed`, `abandoned`). Color a score against the relevant threshold from the language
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
  topic page and overview name and explain statuses the same way.

## Track layout

Every `/:languageId/...` route renders inside `TrackLayout` (`features/languages/components`):

- **App header** (full width) with the sidebar toggle. Dashboard and 404 pages use `AppLayout` instead.
- **Track sidebar** (shadcn `sidebar`): the track switcher and progress, Overview / Interview Center, and the
  curriculum tree (modules → topics with status icons, search, category filters from `ROADMAP_FILTERS`). The
  current topic's module opens and scrolls into view. On desktop it collapses (toggle or Ctrl/Cmd+B; remembered
  in localStorage under `track-sidebar-open`); below `md` it is an off-canvas sheet. Pages can open a module in it
  with `useCurriculumTree().revealModule(moduleId)` (module cards, locked topics, the topic breadcrumb).
- **Mentor** (`MentorProvider`): a floating "Ask mentor" button (bottom right; the React Query devtools are bottom
  left), "/" outside text fields or Ctrl/Cmd+J, and a right-side sheet (lazy-loaded). The conversation and
  unsent draft are kept per language + topic in `mentor/store.js` (topic-less on overview and interview pages);
  replies and failures are written to the store by the mutation, so they survive closing the sheet or
  navigating. `useMentor().askAbout(text)` opens it with the text quoted (used by `SelectionAskMentor`).
- The accent variables are set on the layout and on `<body>`, so portals (sheets, menus, tooltips) get them too.

The topic page keeps a compact header and a sticky tab bar. `LessonReader` splits the lesson at its `##`
headings (`splitLessonSections`, text before the first one is "Introduction") and shows one section at a time
or the whole lesson ("Show all", scroll-spy); the mode is remembered under `lesson-reading-mode`. A locked
topic explains what blocks it with `findUnlockBlocker` (prerequisite modules, or the earlier topic of the same
module).

## Languages are data, not code

Nothing in the UI is written for a specific language. Languages come from `GET /api/languages`:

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
  plain-text editor, and an unknown runner shows "Code execution isn't available for this language yet".

To add a language with code execution: add its content folder in the backend, then (optionally) a CodeMirror
loader in `editorLanguages.js` and a worker plus registry entry in `runtimes/`.

## Code runners

`runtimes/registry.js` maps a runner id to a runner with one interface:

```js
run({ code, functionName, tests, onStatus }); // -> { results: [{ passed, actual, expected, error }], stdout, error }
```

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
  `None`. A load that fails or times out shows "Couldn't load the Python runtime — check your network…"; a run
  that times out (e.g. an infinite loop) replaces the worker.

Code runs in the learner's browser, so **challenge scores are self-reported**: the frontend submits the number
of tests that passed, and the backend can't verify it. That is fine for self-study, but these scores must not be
treated as proof of skill.

## Tests

Vitest with jsdom and Testing Library (`npm test`). Tests sit next to the code as `*.test.js(x)` and focus on
pure logic: score tones, routes, color contrast, the JavaScript runner's comparison and console formatting,
lesson sections and unlock blockers (`topics/utils`), curriculum filtering and grouping (`languages/utils`) and
mentor quoting (`mentor/utils`).

## Theme

Light and dark mode use shadcn's CSS variables in `src/index.css` and the `dark` class on `<html>`. The choice
is saved in localStorage (`ThemeToggle`); `index.html` applies it before the first paint.

## Brand

The logo is a "U" with its hood lifted and a cursor inside: the code under the hood.

- `public/favicon.svg` is the source artwork. `favicon-32.png`, `apple-touch-icon.png` (180px) and
  `icon-512.png` are rendered from it.
- `src/components/brand/LogoMark.jsx` draws the same artwork inline; keep it in sync with the SVG.
- The app name lives in one place: `APP_NAME` in `src/lib/constants.js`.

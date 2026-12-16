# Underhood UX plan

This is an audit of the app as a brand-new user would find it (empty progress, JavaScript and Python
tracks), followed by a prioritized plan. Three layouts are being redesigned at the same time and are
not critiqued here: the **track sidebar** (curriculum tree), the **topic page layout** (sticky tabs,
section-by-section reader, "On this page") and the **mentor slide-over**. This plan only says where
they fit (section 2) and what they must show (sections 3 and 7).

Note: while this audit ran, the `Roadmap*` components were replaced by `Curriculum*` and `TrackSidebar*` (uncommitted work); file references below use the new names where known.

Screenshots are in `/tmp/claude-1000/s/927027239263/scratchpad/ux/shots/` (1440x900 desktop, 390x844 mobile):

| File | Screen |
|---|---|
| `01-dashboard.png`, `12-dashboard-dark.png`, `13-dashboard-mobile.png` | Dashboard: light, dark, mobile |
| `02-track-js.png` (full page), `10-track-python.png`, `14-track-mobile.png` | Track page |
| `04-topic-cached-fold.png`, `18-topic-lesson-end.png`, `15-topic-mobile.png` | Topic, Lesson tab: top, end, mobile |
| `05-topic-locked.png` | Locked topic |
| `06-topic-practice.png`, `07-topic-assessment.png`, `08-topic-interview.png` | Practice, Assessment and Interview tabs |
| `09-interview-center.png` | Interview Center, empty |
| `11-notfound.png`, `16-assessment-404.png`, `17-interview-404.png` | Unknown track, unknown assessment, unknown interview |

States I couldn't reach without triggering the AI (assessment questions and results, challenge
workspace, interview chat and evaluation, populated scores) were reviewed in the code instead.

---

## 0. Summary: the 8 biggest problems

1. **Nothing explains how the app works.** The dashboard (`01`) shows two cards full of empty
   numbers ("No data yet", "—", "0 of 186") and a comparison table of the same empty numbers. The
   learn → assess → practice → interview → evaluation loop is never described anywhere in the UI.
2. **A new user can open 1 topic out of 186.** Every module needs the one before it
   (`02`: modules 2 to 30 are all locked). Someone who came for "Interview prep" or "DSA" sees
   only locks, and the first step is a 90% assessment on *JavaScript history*. The UI never
   says this up front, or explains why.
3. **No single next step on the topic page.** Four tabs of equal weight (Lesson, Practice,
   Assessment, Interview) in an order that doesn't match the loop. "Mark as learned" sits at the
   very bottom of an 8,000px lesson (`18`), and nothing after it points to the assessment.
4. **The AI key problem only shows up after a failed action.** There is no proactive check, so the
   first click on anything AI-backed fails.
5. **Too many terms for the same thing.** Topic and concept, completed and passed and learned,
   "Interview ready" used for two different things, "Applied weight", "Contribution … pts",
   "Provisional" (section 4).
6. **The evaluation is shown in 4 places** (dashboard card, comparison table, track page panel,
   readiness card), and always as a spreadsheet before any plain-language summary.
7. **Badge noise.** The topic header has 7 badges (`04`), and every roadmap row has 4, three of them
   "Assessment —", "Interview —" and "Coding —" (`02`).
8. **Mobile is broken.** Every page scrolls sideways at 390px: the header is wider than the screen
   (measured `scrollWidth` 478 to 703px; `13`, `15`). The track switcher cuts off as "JavaScript
   Engineerin" even on desktop.

---

## 1. First-run experience

### Findings

| # | Where | What a new user sees | Problem |
|---|---|---|---|
| F1 | Dashboard (`01`) | "Your learning tracks" plus a one-line description | It doesn't say what you *do* here, in what order, or what "evaluation" means |
| F2 | Dashboard cards | Progress 0%, Status "Not started", Assessments "—", Overall evaluation **"No data yet"** in 24px bold | Empty data is the loudest thing on the page. "No data yet" reads like an error |
| F3 | Dashboard table | "All tracks at a glance": every cell "—", plus "* Provisional" in the footnote while there is no asterisk anywhere | Repeats the cards and teaches nothing |
| F4 | Track page (`02`) | 4 cards of zeros ("0 Interview ready", "0 Need improvement" in red), "Nothing waiting.", "Nothing flagged right now." | Six empty widgets come before the curriculum (which starts at y≈860) |
| F5 | Roadmap | 29 of 30 modules locked; "Requires: …" only shows when a module is expanded | The gating rule (pass each topic's assessment at 90%, in order) is never stated |
| F6 | AI | `AiNotConfiguredBanner` only appears in place of a failed request | A self-hoster without a key finds out on the first click (lesson, assessment, challenge…) |
| F7 | Network error | "Cannot reach the backend. Is the API server running on port 8000?" (`lib/apiClient.js`) | Docker runs the API on 8001, so the hint is wrong |
| F8 | Topic page | The lesson starts generating as soon as a topic opens (10–60s) | A first-time user doesn't know the AI writes lessons once and caches them |

### Proposal

**1a. "How Underhood works" guide** (new `features/onboarding/HowItWorks.jsx`). Show it as a
dismissible panel at the top of the dashboard on first visit (`localStorage underhood.onboarded`),
and keep it reachable from a "How it works" link in the header and in the empty states.

> **How Underhood works**
> Pick a language track. Each one is complete and scored on its own.
> 1. **Read** the lesson for a topic. The AI writes it the first time you open it.
> 2. **Pass the quiz** with 90% or more. This completes the topic and unlocks the next one.
> 3. **Practice** with coding challenges that run in your browser (optional, but scored).
> 4. **Interview**: an AI interviewer asks you 6 questions on a completed topic and scores your answers.
>
> Your **track score** combines quizzes (35%), interviews (35%) and coding (30%).
> Stuck? Ask the **mentor** on any topic.
> [Start with JavaScript →] [Start with Python →]

**1b. AI status, checked up front.** Add `ai_configured: bool` to `GET /api/health` (backend,
`app/main.py`), and a `useAiStatus()` hook. When it's false, show one global banner under the header
(reusing `AiNotConfiguredBanner`), and disable AI buttons with a tooltip saying "Needs an AI key"
instead of letting them fail.

**1c. Empty states that teach** (copy in section 4.3). Replace every block of zeros with one
sentence and one action. On a track with no completed topics, the track overview shows only
a "Start here" card, the "How it works" steps and the curriculum. Hide the readiness, weak-area and
recent-interview widgets until they have data.

**1d. Explain the locks before they appear.** At the top of the curriculum: "Topics unlock in
order. Pass a topic's quiz (90%+) to open the next one. Data structures & algorithms opens after
*Functions, Scope and Closures*." Compute the DSA line from module prerequisites, not hard-coded.

**1e. Product decision (flag, not P0):** let users **read** locked lessons (preview) and lock only
quizzes and interviews, or add a "test out of this module" quiz. Strict order with a 90% bar on a
history topic is the biggest early drop-off risk for an interview-prep audience. This needs a
backend change (`progress.py` unlocking, and the lesson endpoint must allow locked topics).
*Outcome: tried as "lessons open, progress gated", then reversed by the user on 2026-12-16: locked
topics are fully locked, lesson included (see P2-1).*

---

## 2. Information architecture and navigation

### Current pages and routes

| Route | Page | Header nav | Breadcrumb |
|---|---|---|---|
| `/` | Dashboard | "Dashboard" | none |
| `/:lang` | Track page (overview, evaluation, roadmap) | "Roadmap" | Dashboard › |
| `/:lang/topics/:id` | Topic | none | Dashboard › JavaScript Engineering › |
| `/:lang/assessments/:id` | Assessment | none | **Roadmap** › Topic › |
| `/:lang/interviews` | Interview Center | "Interview Center" | **Roadmap** › |
| `/:lang/interviews/:id` | Interview session | none | Roadmap › Interview Center › |

Problems:

- **One page has 3 names**: "Roadmap" (nav and breadcrumbs), "JavaScript Engineering" (title and topic
  breadcrumb), "Open roadmap" (button).
- Breadcrumbs start at "Dashboard" on some pages and "Roadmap" on others.
- The track page is overview, evaluation and curriculum in one 3,100px page (`02`).
- **Duplicates:** the dashboard card and comparison table show the same numbers. "Needs
  improvement" appears on both the track page and the Interview Center. "Recent interviews" (track
  page) repeats the Interview Center history. The evaluation appears in 4 places. The readiness card
  ("Interviewed, not ready yet", "Awaiting an interview") repeats the mastery statuses under other names.
- There's no place to see all your quiz and challenge attempts across topics. They only exist per
  topic, inside tabs.

### Target structure

```
Global header (all pages):  [Logo → Home]  [Track switcher]  ……  [How it works] [Theme]
                            (no Dashboard/Roadmap/Interview links in the header)

Home  /                     All tracks: one compact card per track + "How it works" (first run)

Track sidebar (/:lang/*, being built by the other engineer)
  ├─ Overview      /:lang                 "Continue" card, progress, score summary, what needs attention
  ├─ Curriculum    (tree in the sidebar)  modules → topics with one status icon each, lock icons
  ├─ Interviews    /:lang/interviews      start (pick topics) + interview history
  └─ Progress      /:lang/progress  (new) full evaluation, per-category detail, all attempts (quizzes,
                                          challenges, interviews), weak areas
Topic             /:lang/topics/:id      path component + tabs + reader (other engineer)
  ├─ Quiz attempt /:lang/assessments/:id (full page, focus mode, breadcrumb back to topic)
  └─ Interview    /:lang/interviews/:id  (full page, focus mode)
Mentor: slide-over opened from a button in the track header/topic page, with the current topic as context;
        on non-topic pages it opens with "no topic" context (needs backend to accept topic_id = null).
```

Rules:

- **Breadcrumbs** always run `Track › Module › Topic` (no "Dashboard"; the logo goes home). The
  quiz page: `JavaScript › Module › Topic › Quiz, attempt 3`. The interview: `JavaScript › Interviews ›
  {date}`.
- **One home for each piece of data:**

| Data | Shown in full at | Summarized at | Remove from |
|---|---|---|---|
| Track score and categories | Progress page | Overview (one line + score), Home card (score only) | Dashboard comparison table, `EvaluationPanel` on the overview |
| Interview readiness counts | Progress page | Overview "Needs attention" list | `ReadinessSummary` 4-number card |
| Weak areas | Progress page | Overview "Needs attention" (top 3) | Interview Center sidebar |
| Interview history | Interviews page | Topic › Interview tab (this topic only) | `RecentInterviewsCard` |
| Topic status | Curriculum tree (icon), topic path | — | Roadmap row badges ×4, topic header badges |

- **Delete `LanguageComparisonTable`**, or show it only with 2+ tracks that each have a score. The
  cards already put the tracks side by side.
- The **track switcher** keeps the current section (this already works in `LanguageSwitcher.switchTarget`).
  Make it wide enough for the name, or show the short `name` ("JavaScript") instead of `track_name`.

---

## 3. Core learning loop per topic

### Findings

- The tabs (`04`) are in the order Lesson, Practice, Assessment, Interview, while the loop is
  read → quiz → practice → interview. Every tab looks equally available, and the header doesn't show
  which step you're on.
- The quiz can be started before reading. That's fine, but nothing recommends the order.
- "Mark as learned" is only at the end of the lesson (`18`). Afterwards the button turns into
  "Marked as learned (undo)" and nothing suggests the quiz.
- After a **failed** quiz, the results page offers "Review and try again", which goes to the
  Assessment tab, not to the lesson or the questions answered wrong. After a **pass**, "Back to topic"
  goes to the Interview tab, but there's no message saying the next topic just unlocked.
- The bottom navigation (`05`, `06`) links to the next topic as normal text even when it's locked.
- The Interview tab, when locked (`08`), says "Interviews open after the assessment" but has no button.
- The Practice empty state's "New challenge" is a solid primary button, competing with the quiz.

### Proposal: `TopicPath` component

New `features/topics/components/TopicPath.jsx`, shown under the topic title (and mirrored as icons
on the sticky tabs). Four steps, each with a state and **exactly one primary button for the whole
topic**:

```
 ① Read ──── ② Quiz (90%) ──── ③ Practice ──── ④ Interview
   ✓ done       ● 72% last try     optional         🔒 after quiz
                                            [ Retake quiz → ]   (the only primary button)
```

| Topic state (from `concept`) | Step states | Primary button | Supporting text |
|---|---|---|---|
| `!unlocked` | all locked | "Go to {previous topic}" | "Locked. Pass the quiz for *{previous}* (90%+) to unlock this topic." |
| `not_started` | 1 current | "Start reading" (scrolls to the lesson) | "Read the lesson, then take the quiz." |
| `learned`, no quiz attempt | 1 done, 2 current | "Take the quiz" | "10 questions, pass mark 90%. About 10 minutes." |
| quiz in progress | 2 current | "Continue quiz" | "You have an unfinished quiz." |
| quiz failed (last < 90) | 2 current, shows last score | "Retake quiz" (+ secondary "Review answers") | "Last score 72%. You need 90%. Review the questions you missed first." |
| `assessment_passed`, no interview | 2 done, 3 optional, 4 current | "Start interview" | "Topic complete. Next topic unlocked: *{next}*." (+ link) |
| `interview_attempted` | 4 current, shows score | "Interview again" | "Last interview 64%. 80% makes this topic interview-ready." |
| `interview_ready` | all done | "Next topic →" | "Interview-ready. Keep practicing, or move on." |

Rules:

- Practice is **never** the primary action. It shows "optional · scored" and a secondary link.
- "Mark as learned" also goes in the path's step 1 (a checkbox-style toggle: "I've read this"), as
  well as at the end of the reader. Once checked, the primary button becomes "Take the quiz".
- Reorder the tabs to **Lesson · Quiz · Practice · Interview**, matching the path. Show a lock icon
  on the Interview tab while it's locked, and put a "Take the quiz" button in its empty state.
- `TopicNavigation`: mark a locked next topic with a lock icon and the text "(locked)".
- **Quiz result page:** when passed, show a success panel: "Passed, topic complete. *{next topic}* is
  now unlocked." Buttons: **[Next topic →]** (primary), [Start an interview] and [Back to topic]
  (secondary). When failed: "72%, needs 90%. You missed 3 of 10." Buttons: **[Review the lesson]**
  (primary), [Retake quiz]. Then list the wrong questions first.
- The `ScoreBadge`s in the topic header move into the path steps.

---

## 4. Terminology and copy

### 4.1 Inconsistencies found

| Concept | Terms in use (file) | Problem |
|---|---|---|
| A unit of the curriculum | "topic" (roadmap, topic page), "concept" (`ConceptScoreBadges`, "Concept interviews", "completed concept", "concepts evaluated", Interview Center "All concepts") | Users can't tell they're the same thing |
| The 90% test | "Assessment", "Topic assessment", "Take it again", "Submit assessment" | "Assessment" is formal and ambiguous next to "evaluation" |
| Finishing a topic | "completed" (dashboard "topics completed"), "passed" (track page "topics passed"), "Learned" (status), "Completed" (attempt status) | "Completed" means both "quiz passed" and "attempt submitted" |
| Interview verdicts | "Interview ready" = mastery status **and** a single interview's verdict; "Interviewed, not ready yet" = "Interview attempted"; "Not ready yet" | One label for two things, two labels for one thing |
| Waiting for an interview | "Awaiting interviews", "Awaiting an interview", "Nothing waiting." | Jargon |
| Weak areas | "Needs improvement", "Need improvement" (`ReadinessSummary`), "Weak areas" (interview report) | Spelled 3 ways |
| Coding | "Practice" tab, "coding challenges", "Coding performance" (category), "Coding" badge | 4 names |
| Overall score | "Overall evaluation", "Language evaluation", "Overall", "evaluation" (interview report too) | "Evaluation" is also the interview report |
| Incomplete score | "Provisional", "* Provisional: not enough evaluations yet" | Unclear what you should do about it |
| Score maths | "Weight", "Applied weight", "Not counted", "Contribution … pts", "Concepts (attempts)" | Spreadsheet language |
| Product unit | "track", "language", "JavaScript Engineering", "Roadmap" | Three names for one page |
| Progress status | "Not started / In progress / Completed" (track) vs the mastery statuses | Two status systems side by side |
| Abandoned | "Abandoned" badge with no explanation (`07`) | Reads like something went wrong |

### 4.2 Glossary (one term per concept)

| Use | Don't use | Definition shown in the UI (tooltip or help) |
|---|---|---|
| **Track** | language (in UI copy), Roadmap, Engineering | "A complete course for one language." The page is called by the language name: "JavaScript" |
| **Module** | section | A group of topics |
| **Topic** | concept | One lesson with its quiz, practice and interviews |
| **Lesson** | — | — |
| **Quiz** | assessment, test | "10 questions. Score 90% or more to complete the topic." |
| **Complete** (topic) | passed, completed topics | A topic is complete when you pass its quiz |
| **Read** (marked) | learned | "You marked the lesson as read" |
| **Practice** / **coding challenge** | coding performance | Category name: **Coding** |
| **Interview** | concept interview, technical interview | — |
| **Interview report** | evaluation (for one interview) | — |
| **Track score** | overall evaluation, language evaluation | "Quizzes 35%, interviews 35%, coding 30%" |
| **Early estimate** | provisional | "Based on fewer than 3 topics in a category. It will settle as you do more." |
| **Interview-ready** (topic status) | — | "Quiz passed and latest interview score ≥ 80%" |
| Interview verdict: **Strong / Close / Keep practicing** | Interview ready / Almost ready / Not ready yet | Verdict on one interview (≥80 / 70–79 / <70) |
| **Needs work** | needs improvement, need improvement, weak areas | — |
| **Ready to interview** (list) | awaiting interviews | Topics with the quiz passed but no interview yet |
| **Stopped** (attempt) | abandoned | "You left or replaced this attempt. It doesn't count." |

Topic statuses (curriculum icon + label): **Locked · Not started · Read · Complete · Interviewed ·
Interview-ready**. Code values stay the same (`assessment_passed` → "Complete", `interview_attempted`
→ "Interviewed"). Change only `MASTERY_STATUS_LABELS`, `READINESS_LABELS`, `CATEGORY_LABELS` and
`ATTEMPT_STATUS_LABELS`. Add a `locked` display state on the frontend for `!unlocked`.

### 4.3 Rewritten microcopy

| Where | Now | Proposed |
|---|---|---|
| Dashboard title and description | "Your learning tracks" / "Each language is a complete, independent track…" | "Learn a language from the inside out, then prove it in an interview." / "Each track is scored on its own." |
| Dashboard card, empty | "Overall evaluation: No data yet" | (hide) → "Not started. Your first topic: *{title}*" + **[Start JavaScript]** |
| Card button | "Next: Origins at Netscape and the Road to Standardization →" | **"Continue"** / **"Start"**, with the topic title as small text above the button |
| Track progress hint | "0 of 186 topics passed · 0 marked learned" | "0 of 186 topics complete" |
| Locked topic | "Pass the assessment of the topics before it to unlock it." | "Locked. Complete *{previous topic}* by passing its quiz (90%+) to unlock this topic." |
| Locked module | "Requires: Language Fundamentals" | "Unlocks when you complete *Language Fundamentals*." |
| Quiz intro | "Concept, output prediction, debugging, internals and scenario questions. Score 90% or more to complete the topic and unlock interviews on it." | "{n} questions: concepts, predicting output, debugging and more. Score **90%** to complete this topic, unlock the next one and open interviews. Short answers are graded by AI." |
| Quiz start | "Start assessment" / "Take it again" | "Take the quiz" / "Retake quiz" |
| Quiz submit | "Submit assessment" (no check for unanswered questions) | "Submit quiz". If any are unanswered: confirm "3 questions are unanswered and will score 0. Submit anyway?" |
| Mark read | "Mark as learned" / "Marked as learned (undo)" | "Mark as read" / "✓ Read" (toggle, with tooltip "Click to undo") |
| Regenerate | "Regenerate lesson" (no confirm) | "Rewrite this lesson". Confirm: "The AI will write a new version (10–60 s). The current one will be replaced." |
| Challenge submit | "Submit result" (disabled, no reason) | "Submit score". When disabled: "Run the tests on your current code first." |
| Practice empty | "No coding challenges yet" | "Practice with a coding challenge. It runs in your browser. Optional, and counts toward your Coding score." [New challenge] (secondary style) |
| Interview tab, locked | "Interviews open after the assessment" | "Pass this topic's quiz to unlock interviews." + [Take the quiz] |
| Interview Center, empty | "Pass a topic's assessment to unlock interviews on that concept." | "No topics ready yet. Complete a topic (pass its quiz) and it will show up here." + [Continue {next topic}] |
| Abandon interview | "Abandon" | "End without scoring" |
| Abandoned notice | "This assessment was abandoned" | "This quiz was stopped. You started a newer one, so this one can't be submitted and doesn't count." |
| Provisional | "Provisional" | "Early estimate" (tooltip lists what's missing: "Complete quizzes in 2 more topics…") |
| Network error | "…Is the API server running on port 8000?" | "Can't reach the Underhood server. Check that the backend is running (`make up`)." |

**AI waiting states** (all go through `AiWorkingNotice`; see 7):

| Action | Title | Second line |
|---|---|---|
| Lesson | "Writing your lesson…" | "First time only. It's saved for next time. Usually 10–60 s." |
| Quiz start | "Writing your quiz…" | "Usually 10–60 s." |
| Quiz submit | "Grading your answers…" | "Short answers are graded by AI. Usually 10–30 s." |
| Challenge | "Creating a coding challenge…" | |
| Interview start | "Preparing your interviewer…" (as a panel, not inside the button) | |
| Interview turn | "The interviewer is reading your answer…" | |
| Last answer | "Writing your interview report…" | "This one takes longest, up to a minute." |
| Mentor | "The mentor is thinking…" | |
| After 20 s, any of these | | "Still working. The AI provider may be busy. We'll keep retrying for up to 30 s more." |

---

## 5. Scores and evaluation

### Findings

- `EvaluationPanel` (`02`) leads with a 6-column table (Score, Weight, Applied weight, Contribution,
  Concepts (attempts)) and a paragraph of method text. It's accurate, but not something a learner can use.
- "No data yet" in 36px is the largest text on the track page.
- `ReadinessSummary` shows 4 big colored zeros: a green 0 and a red 0 suggest a judgment that isn't
  there.
- Coding `ScoreBadge`s use the default 80 as "good", while there's no coding pass mark. Because the
  runner is in-browser, coding scores are self-reported (`frontend/README.md`), and the UI doesn't say so.
- `ConceptScoreTrends` charts the **overall** interview score against every topic in a multi-topic
  interview. `SCORING.md` says each topic gets its own `topic_scores` value, so the trend can show a
  number that differs from the topic's real interview score. Use `evaluation.topic_scores` when present.
- The 90% rule is explained only in the quiz tab and the result page ("Pass mark: 90%"). Rounding
  ("89.96% fails even though it shows 90.0%", per SCORING.md) is invisible. The page shows
  `Math.round` → "90%" with a red "Not passed".

### Proposal: summary first, details on demand

**Overview, track score card**:

```
Track score  72%   Early estimate
"You're strongest in quizzes (91%). Interviews (58%) are pulling your score down.
 Interview on 2 more topics to firm this up."
 Quizzes 91% ▮▮▮▮▮▮▮▮▮░   Interviews 58% ▮▮▮▮▮▮░░░░   Coding: none yet
 [How is this calculated?]  → Progress page
```

- Write the sentence on the frontend from the categories: the highest category, the lowest, and the
  biggest missing input. No AI call.
- Empty state: "Your track score appears after your first quiz. It combines quizzes (35%),
  interviews (35%) and coding (30%)."
- **Progress page "How is this calculated?"**: keep the table, with columns renamed to
  **Category · Your score · Counts for · Points** ("Counts for 50% (35% normally; coding has no data
  yet, so the others count more)"). Move `evaluation.method` into a collapsible "Details" section, and
  link to an in-app version of SCORING.md.
- **Readiness**: replace the 4-number card with a "Needs attention" list on the overview, showing at
  most 5 rows, each with one action: "Ready to interview: *Closures* [Start interview]",
  "Needs work: *Coercion*, quiz 70% [Retake quiz]". Hide the list when it's empty.
- **Formatting the pass mark**: show one decimal when a score is between 89.5 and 90
  ("89.96% → 89.9%"). Add a helper `formatScoreAgainst(score, threshold)` in `lib/format.js`.
- **Coding scores**: label them "self-checked in your browser" in the Progress details.
- **Interview report** (`InterviewEvaluation`): start with the verdict ("Close, 74%. 80% makes
  *Closures* interview-ready."), then strengths, weaknesses and the 7 competencies as a compact
  bar list, with ideal answers collapsed per question. Today the "Ideal answers" card is always fully
  expanded and makes the page very long.

---

## 6. Visual hierarchy and density

### Findings

- Topic header (`04`): module, category, level, status and 3 score badges make 7 pills with similar
  styling. The module badge is a filled pill, which makes it look clickable.
- Roadmap rows (`02`): 4 pills per row × 7 rows, mostly "—". Locked rows still show "Not started".
- "Not started" uses the `info` tone, which is the track color. On JavaScript it's yellow, so it looks
  like a warning (`01`).
- Dashboard cards: Status, Assessments, Current module and Overall evaluation are 4 label/value
  pairs of equal weight, then 2 buttons. The "Next: {long title}" button wraps on narrow cards.
- Each page has several primary buttons: Practice "New challenge" (solid) next to the topic tabs,
  "Start interview" on every Awaiting row.

### Guidelines (add to `frontend/README.md` under Conventions)

1. **One primary button per view.** On topic pages it belongs to `TopicPath`; everything else is
   `outline`/`ghost`. Track-colored (`bg-track`) buttons only for "Continue/Start" on Home and the overview.
2. **Badges are only for status, never for metadata.** The module and level go in the breadcrumb or a
   muted text line ("Module 1 · Beginner"). At most **one status badge** per row. Don't render a score
   badge for a missing score: leave it out, never show "Label —".
3. **Status = icon + label** with fixed tones that don't depend on the track:
   Locked (neutral, lock icon), Not started (neutral, empty circle), Read (neutral, book icon),
   Complete (success), Interviewed (warning), Interview-ready (success, award icon). The track
   color is for brand accents and progress bars only, never for meaning.
4. **Cards** hold one idea with a title and at most one action. No card for a single empty sentence.
   Hide empty widgets.
5. **Widths**: app shell `max-w-6xl` (current); reading column `max-w-[72ch]`; forms and quiz
   `max-w-3xl`; tables full width with horizontal scroll inside the card (`overflow-x-auto`).
6. **Spacing**: page sections `space-y-8`, inside cards `space-y-4`, inside rows `gap-2`. Page title
   → content 24px, same on every page (today TrackPage uses `mt-8` while others use `space-y-6`).
7. **Large numbers** (`text-4xl`) only for a real score, never for "No data yet" or 0.

---

## 7. States

| State | Current | Problem | Standard |
|---|---|---|---|
| Page loading | Skeleton lines (`LoadingState`); `TrackLayout` shows skeletons with no label | Fine | Keep. Add page-shaped skeletons for the topic and track pages |
| AI working | `AiWorkingNotice` (dashed box, spinner) for lesson/quiz/challenge; "Thinking…" text for mentor; "Preparing…" inside the button for interview start | 3 different patterns; no elapsed time; no rate-limit message | One `AiWorkingNotice` with: title, expected time, a **seconds counter**, and the "still working" line after 20 s (copy in 4.3). Use it everywhere, including interview start and mentor |
| AI error (502 `ai_error`) | Red `ErrorBanner` "Something went wrong" + backend message + "Try again" | Title is generic | Title "The AI didn't respond"; for a rate limit "The AI provider is busy. Wait a minute, then try again." Map by `error.code` in `ErrorBanner` |
| AI not configured (503) | `AiNotConfiguredBanner` replaces the failed content | Only after a failure | Proactive global banner (1b), plus disabled AI buttons with a reason |
| Not found record | `/javascript/assessments/999999` shows "Something went wrong · Assessment not found · Try again" (`16`) | Retry can't help | Map 404 to `NotFoundPage` ("This quiz doesn't exist. [Back to {track}]") in `QueryState` or the pages |
| Empty | Mixed: dashed `EmptyState`, bare muted sentences ("Nothing waiting.") | Inconsistent; teaches nothing | Always `EmptyState`: what this is + how to fill it + one action, or hide the widget |
| Locked | Topic: `LockedTopicNotice` (`05`); Interview tab: `EmptyState`; module: lock icon + "Requires" | Mentor and practice copy still visible next to a locked topic; status badge says "Not started" | Status "Locked" everywhere; path component shows the unlock rule and a link to the blocking topic |
| Abandoned / stopped | Quiz list row "Abandoned" with only a date (`07`); interview: empty state + transcript | No reason given; the row isn't explained | "Stopped · replaced by a newer quiz" as the row subtitle; a muted style; never red |
| Unsaved work | Quiz answers live only in `useState` (`AssessmentForm`): a reload or navigation loses them; starting a new quiz from another tab abandons the old one silently | Data loss | Save quiz drafts to `localStorage` by attempt id (like challenge drafts); `useBlocker` confirm when leaving a quiz with answers; the path shows "Continue quiz" for an in-progress attempt instead of starting a new one |
| Truncated AI output | The cached lesson ends mid-sentence: "Modern engines (V8, SpiderMonkey" (`18`) | Looks broken | Backend: detect `finish_reason == "length"` and retry or raise; frontend: nothing to do |
| Toasts vs inline | Mark-learned and start-interview errors are toasts; everything else inline | Inconsistent | Errors inline next to the button that failed; toasts only for success confirmations ("Topic complete. *X* unlocked") |

---

## 8. Accessibility and mobile

| # | Issue | Evidence | Fix |
|---|---|---|---|
| A1 | **Horizontal scroll on every page at 390px**: the header (nav + 192px switcher + theme) is wider than the screen | `scrollWidth` 478 (Home), 628 (track), 703 (topic); `13`, `15` | Below `md`: logo + switcher (icon/short name) + menu button; nav moves into the sidebar sheet (`ui/sheet.jsx` is already added) |
| A2 | Track switcher truncates "JavaScript Engineerin" | `04` | Show `language.name` or let the width fit the content |
| A3 | Comparison table and evaluation table overflow on mobile | `13` | Delete the comparison table (2); wrap other tables in `overflow-x-auto` |
| A4 | Lists in "What this topic covers" don't wrap on mobile | `15` | Check `whitespace` and `min-w-0` in the grid; the layout is being reworked anyway |
| A5 | Readiness numbers use color alone to show good or bad | `02` | Removed by 5; elsewhere always pair color with a word |
| A6 | Focus isn't moved when AI content arrives (quiz page loaded, result shown, lesson written) | code | Move focus to the new heading (`tabIndex=-1`) and announce it with `role=status` |
| A7 | `MentorMessages` list is `aria-live`, so the whole conversation can be re-announced | code | Announce only the latest reply (like `InterviewConversation` does) |
| A8 | Small targets: roadmap filter chips (`size="sm"`, 32px), score badges inside a link | `02` | At least 40px touch targets on mobile; badges outside interactive rows |
| A9 | Quiz: no "skip to next unanswered question"; the count is only at the bottom | code | Sticky footer on the quiz page with "7 of 10 answered · Submit"; unanswered questions marked |
| A10 | `Sparkline` meaning only visual | code | Already has a `label`; add the first → latest values as text |
| A11 | Dark mode | `12` | Fine; keep checking track-colored text with `text-track-ink` |

(The round avatar in the bottom-left of every screenshot isn't in the app code: no such element in
`index.html` or `src`. It probably comes from the browser environment. Ignore it.)

---

## 9. Implementation backlog

P0 + P1 is sized for one engineer in one pass. Items marked ⧉ touch files the other engineer is
changing (sidebar, topic layout, mentor), so coordinate or do them after that work merges.

**Status (2026-12-16):** ✅ = done, ⏭ = not done (reason below the P2 table). Notes on how items
were done where they differ from the table:

- P0-4: `GET /api/health` already returned `ai_configured`; the frontend reads it in
  `features/system/hooks.js` (`useAiStatus`) and AI buttons go through `features/system/components/AiButton.jsx`.
- P0-5 / P2-1: **reversed by the user on 2026-12-16.** A locked topic is fully locked again until the
  previous topic's quiz is passed and its module's prerequisite modules are complete: no lesson (never
  fetched or generated), no "mark as read", quiz, practice or interview; the backend answers 403 `locked`.
  The topic page keeps its header and shows `TopicLockedState` ("This topic is locked", "Complete “X” to
  unlock it.", one "Go to “X”" button). The status label is "Locked". `QuizLockedNote` was deleted.
- P0-6: no "confirm on leave": drafts are saved per attempt in localStorage, so leaving loses nothing.
  Starting a new quiz while one is unfinished asks first (`NewQuizDialog`).
- P1-9: the backend error code is `ai_rate_limited` (`AIRateLimitedError` in `ai/client.py`).
- P2-2: the backend now returns `topic_scores` on each interview summary; trends live in `TopicScoreTrends.jsx`.
- P2-6: already done in the backend before this pass (`finish_reason` check in `ai/client.py`).
- P2-7: "Marked as read" toast only; passing a quiz is announced by the result card, so no extra toast.

### P0: confusing or blocking

| ID | Screen | Problem | Change | Files |
|---|---|---|---|---|
| ✅ P0-1 | All (mobile) | Page scrolls sideways at 390px | Responsive header: collapse nav into a menu/sidebar sheet, shrink the switcher | `components/layout/AppHeader.jsx`, `LanguageSwitcher.jsx` ⧉ (sidebar) |
| ✅ P0-2 | Topic | No single next step; tab order doesn't match the loop | Add `TopicPath` with the state table from section 3; reorder tabs to Lesson · Quiz · Practice · Interview; one primary button | new `features/topics/components/TopicPath.jsx`, `topics/utils.js` (exists now; add `topicNextStep(concept, attempts)`), `TopicTabs.jsx` ⧉, `TopicPage.jsx` ⧉ |
| ✅ P0-3 | Home, first run | The app is never explained | `HowItWorks` panel (first visit, dismissible) + "How it works" header link | new `features/onboarding/HowItWorks.jsx`, `DashboardPage.jsx`, `AppHeader.jsx`, `lib/storage.js` |
| ✅ P0-4 | All AI actions | Missing AI key only shows up after a failure | `ai_configured` in `/api/health`; global banner; AI buttons disabled with a reason | backend `app/main.py`; new `lib/useAiStatus.js` (or `features/system/hooks.js`), `AppLayout.jsx`, `AiNotConfiguredBanner.jsx` |
| ✅ P0-5 | Curriculum / locked topic | Locks unexplained; "Not started" shown on locked topics | Frontend "Locked" status; locked notice names the blocking topic and the 90% rule; one-line unlock rule at the top of the curriculum; next-topic link shows the lock | `MasteryStatusBadge.jsx`, `LockedTopicNotice.jsx`, `TopicNavigation.jsx`, `CurriculumTree.jsx` / `CurriculumModule.jsx` ⧉ (formerly `Roadmap*.jsx`) |
| ✅ P0-6 | Quiz | Answers lost on reload; new quiz silently stops the old one; unanswered questions submitted with no warning | Save drafts to localStorage; confirm on leave; "Continue quiz" when one is in progress; confirm unanswered | `AssessmentForm.jsx`, `TopicAssessmentPanel.jsx`, `features/assessments/store.js` (new) |
| ✅ P0-7 | Quiz result | No next step after passing or failing | Pass: "Topic complete, *X* unlocked" + [Next topic]. Fail: missed questions first + [Review lesson] [Retake] | `AssessmentResults.jsx`, `QuestionResult.jsx` |
| ✅ P0-8 | Record pages | 404 shows "Something went wrong · Try again" | 404 → `NotFoundPage` with a link back to the track | `QueryState.jsx` (prop `notFoundMessage`) or `AssessmentPage.jsx`, `InterviewSessionPage.jsx` |

### P1: clarity and consistency

| ID | Screen | Problem | Change | Files |
|---|---|---|---|---|
| ✅ P1-1 | All | Inconsistent terms | Apply the glossary (4.2): label maps and copy in 4.3 | `evaluation/constants.js`, `interviews/constants.js`, `lib/constants.js`, `languages/constants.js`, all components with copy listed in 4.3 |
| ✅ P1-2 | Home | Card and table duplicate each other; empty numbers dominate | Compact card: name, tagline, progress bar, track score (only if present), one "Start/Continue" button; delete `LanguageComparisonTable` | `LanguageCard.jsx`, `DashboardPage.jsx`, delete `LanguageComparisonTable.jsx` |
| ✅ P1-3 | Track overview | 3,100px page, 6 empty widgets before the curriculum | Overview = Continue card + track score summary + "Needs attention" list (hidden when empty); remove `ReadinessSummary`, `AwaitingInterviewsCard`, `RecentInterviewsCard`, `EvaluationPanel` from it | `TrackPage.jsx`, new `features/evaluation/components/TrackScoreSummary.jsx`, new `NeedsAttentionList.jsx` |
| ✅ P1-4 | Progress (new) | No home for the full evaluation and all attempts | `/:lang/progress`: `EvaluationPanel` (renamed columns, method collapsed), weak areas, interview trends | `app/router.jsx`, `lib/routes.js`, new `features/evaluation/pages/ProgressPage.jsx`, `EvaluationPanel.jsx`, `TrackSidebarNav.jsx` ⧉ |
| ✅ P1-5 | Navigation | 3 names for the track page; mixed breadcrumbs | Header: logo, switcher, help, theme. Track pages: sidebar. Breadcrumbs `Track › Module › Topic` everywhere | `AppHeader.jsx`, `TopicHeader.jsx`, `AssessmentPage.jsx`, `InterviewCenterPage.jsx`, `InterviewSessionPage.jsx` ⧉ |
| ✅ P1-6 | Topic header, curriculum | Badge noise | Metadata as muted text; one status badge; no "—" score badges | `TopicHeader.jsx` ⧉, `CurriculumTopicLink.jsx` ⧉, `ConceptScoreBadges.jsx`, `ScoreBadge.jsx` (render nothing when `score == null` unless `showEmpty`) |
| ✅ P1-7 | Status colors | "Not started" in track yellow looks like a warning | Fixed semantic tones for statuses (6.3); `info` no longer means the track color for statuses | `MasteryStatusBadge.jsx`, `LanguageCard.jsx`, `components/common/tones.js` |
| ✅ P1-8 | AI waiting | 3 patterns; no timer; no rate-limit message | One `AiWorkingNotice` with elapsed seconds and the 20 s "still working" line; use it for interview start and mentor too | `LoadingState.jsx`, `StartInterviewButton.jsx`, `MentorPanel.jsx` ⧉ |
| ✅ P1-9 | Errors | Generic titles; rate limits not named; wrong port in the network error | `ErrorBanner` maps `ai_error` (and a rate-limit message) to friendly titles; fix the port text | `ErrorBanner.jsx`, `lib/apiClient.js`; backend: add `code: "ai_rate_limited"` in `ai/client.py` |
| ✅ P1-10 | Interview Center | Weak-areas card duplicated; empty picker with no way forward | Remove `WeakConceptsCard`; empty state with [Continue {next topic}]; list "Ready to interview" topics first | `InterviewCenterPage.jsx`, `InterviewConceptPicker.jsx` |
| ✅ P1-11 | Interview report | Verdict buried; ideal answers always expanded | Verdict sentence first, collapsible ideal answers, competencies as compact bars | `InterviewEvaluation.jsx`, `CompetencyScores.jsx` |
| ✅ P1-12 | Lesson | "Mark as learned" only at the end; regenerate has no confirm | Toggle in `TopicPath` step 1; confirm dialog before rewriting | `LessonTab.jsx` ⧉, `TopicPath.jsx` |
| ✅ P1-13 | Challenge | "Submit result" disabled with no reason; New challenge is primary | Reason text when disabled; New challenge as secondary | `ChallengeActions.jsx`, `PracticePanel.jsx` |
| ✅ P1-14 | Stopped attempts | "Abandoned" unexplained | Rename to "Stopped" + subtitle explaining why | `lib/constants.js`, `AssessmentAttemptList.jsx`, `AbandonedAssessmentNotice.jsx`, `AbandonInterviewDialog.jsx` |

### P2: polish and bigger bets

| ID | Screen | Change | Files |
|---|---|---|---|
| ✅ ~~P2-1~~ → **P0** | Curriculum | ~~Decided (2026-12-16): lessons are open, progress is gated.~~ **Reversed by the user on 2026-12-16: topics are fully locked** until the previous topic's quiz is passed / the prerequisite modules are complete. A locked topic has no lesson, "mark as read", quiz, practice or interview (backend 403 before any AI call); its page shows a lock state naming the topic to complete, with one button to go there. The mentor stays available | `TopicLockedState.jsx`, `routes/languages.py`, topic page, sidebar tree icons |
| ✅ P2-2 | Interview trends | Use per-topic `topic_scores` for multi-topic interviews | `ConceptScoreTrends.jsx` |
| ✅ P2-3 | Scores | One decimal near the pass mark; coding scores marked "self-checked" | `lib/format.js`, `ScoreBadge.jsx`, `EvaluationPanel.jsx` |
| ✅ P2-4 | Quiz page | Sticky "x of n answered · Submit" footer; jump to first unanswered | `AssessmentForm.jsx` |
| ✅ P2-5 | Focus & live regions | Focus the new heading after AI content arrives; mentor announces only the latest reply | `AssessmentPage.jsx`, `LessonTab.jsx`, `MentorMessages.jsx` ⧉ |
| ✅ P2-6 | Lessons | Detect truncated AI output (`finish_reason == "length"`) and retry | backend `services/lessons.py`, `ai/client.py` |
| ✅ P2-7 | Success feedback | Toasts: "Topic complete, *X* unlocked", "Marked as read" | `assessments/hooks.js`, `topics/hooks.js` |
| ⏭ P2-8 | Help | In-app "How scores work" page rendered from SCORING.md content | new route, `features/onboarding` |
| ⏭ P2-9 | Skeletons | Page-shaped skeletons for track and topic | `LoadingState.jsx`, `TrackLayout.jsx` |
| ✅ P2-10 | Guidelines | Add the section 6 rules to `frontend/README.md` Conventions | `frontend/README.md` |

Not done: P2-8 (an in-app scoring page; the new Progress page's "How is this calculated?" panel
covers the user-facing part, and `docs/SCORING.md` stays the full reference) and P2-9 (page-shaped
skeletons; the existing loading states are short and clear, so this was left for later).

### Suggested order for one pass

1. P0-1, P0-8, P1-9 (small, independent fixes).
2. P1-1 glossary labels (constants first, so later work uses the new words).
3. P0-2 `TopicPath` + `topicNextStep` helper, with unit tests for the state table, then P0-5, P1-12, P1-13.
4. P0-6, P0-7 (quiz flow).
5. P0-3, P0-4 (onboarding + AI status; needs the small backend change).
6. P1-2, P1-3, P1-4, P1-5 (IA cleanup, after the sidebar lands), then P1-6, P1-7, P1-8, P1-10, P1-11, P1-14.

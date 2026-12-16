# How scores work

Every track is scored on its own. A JavaScript result never affects a Python
score, and the other way round.

**Personal learning paths.** A learner with a personal path for a track
([LEARNING_PATHS.md](LEARNING_PATHS.md)) is scored over **the path's topics only**:
statuses, progress, category scores, the early-estimate counts (including the number of
hands-on topics) and the track score all ignore topics outside the path, and attempts on
such topics (from before the path existed) are not counted. Topics unlock in path order: the
first topic is open, each next one opens when the previous quiz is passed, and a stage opens
when the previous stage is complete. Internal users and learners without a profile are
scored over the whole track, as described below. All numbers are percentages (0–100). The defaults
below can be changed in `backend/.env` (see `backend/.env.example`).

The code is in `backend/app/services/scoring.py` (the formulas) and
`backend/app/services/progress.py` (statuses and weak areas). In the app, the
**Progress** page of each track shows the same numbers with a plain-language summary.

Words used here match the app. The API and code use older names for some of them:
quiz = `assessment`, topic = `concept` in some places, read = `learned`,
stopped = `abandoned`, track score = `overall`, early estimate = `provisional`.

## The three categories

| Category | Where scores come from | One attempt's score |
|---|---|---|
| **Quizzes** | Topic quizzes | Average of the question scores: multiple choice is 0 or 1, short answers are graded 0–1 by the AI against a rubric |
| **Interviews** | Mock interviews | One score per topic: the average of the 7 competency scores for a single-topic interview, the evaluator's per-topic score for a multi-topic one (see [Interviews](#interviews)) |
| **Coding** (called **Practice** in skill tracks) | Practice exercises on hands-on topics: coding or SQL challenges (self-checked: tests run in your browser), or hands-on tasks reviewed by the AI | Challenges: tests passed ÷ tests total. Reviewed tasks: the average of the AI's 0–1 score for each rubric requirement, × 100 |

### Coding and Practice

The API calls the third category `coding` in every track; the app names it **Coding** in
language tracks and **Practice** in skill tracks. Only **hands-on topics** (`hands_on: true`
in the curriculum) have practice exercises, so:

- this category only ever has scores for hands-on topics. The Progress page shows it as
  "N of M hands-on topics", and the API returns that M as `topics_available` on the category
  (`null` for quizzes and interviews, which every topic has);
- the early-estimate rule (below) asks for at most as many evaluated topics as there are
  hands-on topics, and a track with no hands-on topics never shows the category as missing.

Scores of challenges whose tests run in your browser are **self-reported**: the app sends the
number of passing tests. AI-reviewed tasks are **graded by the server**: you send only your
answer, and the AI scores every requirement of the hidden rubric. If the review fails (or misses
a requirement), nothing is recorded and the task stays in progress, so you can submit again.

Only **completed** attempts count:

- A quiz counts once it is submitted and graded.
- A challenge counts once it is submitted (a reviewed task once the AI's review is stored).
- An interview counts only after its last question is answered and the evaluation
  is produced.
- **Stopped attempts never count**, though they stay in the history. You can
  stop a quiz, challenge or interview yourself; starting a new quiz or
  challenge for a topic automatically stops the unfinished one.
- Every retry is stored as a **separate attempt**. Nothing is overwritten.
- If the AI fails to grade every short answer, or fails to score every interview
  competency (or every topic), nothing is counted as 0: the attempt stays in
  progress and you can retry (resubmit the quiz, or continue the interview).
- Attempts for a topic that has since been removed from the curriculum are ignored.

## Step 1: a topic's score in a category

For each topic, the latest **5** completed attempts in that category are
combined into a **recency-weighted average**. The newest attempt has weight 1, the
one before it 0.7, then 0.49, and so on (each older attempt is worth 0.7 of the next
newer one):

```
score = Σ (0.7^i × attempt_i) / Σ 0.7^i      i = 0 for the newest attempt
```

Example: attempts 50 (newest) and 85 give (50 + 0.7 × 85) / 1.7 = 64.4.

## Step 2: a category's score

The plain average of the topic scores of every topic with at least one
completed attempt in that category. Topics with no attempts are not included.

## Step 3: the track score

| Category | Weight |
|---|---:|
| Quizzes | 35% |
| Interviews | 35% |
| Coding / Practice | 30% |

The track score is the weighted average of the categories **that have data**. If
a category has no completed attempts yet, it is left out and the remaining weights
are scaled up to add to 100%. A missing category is **never counted as 0 and never
as 100**.

Example: quizzes 100 and interviews 50, with no coding yet. The weights become
50% and 50%, so the track score is 75.

Each category's **contribution** (its effective weight × its score) is shown
separately, and the contributions add up to the track score. The app shows it in the **Points** column.

### Early estimates

The track score is marked **early estimate** while any category has no data, or has
fewer than **3** evaluated topics (for Coding/Practice: fewer than 3, or than the number of
hands-on topics if the track has fewer). A category no topic of the track can have is never
counted as missing. The reasons are listed alongside the score.
With no completed attempts at all, there is no track score (it shows as empty,
not 0% or 100%).

## Why scores can't be inflated

- **No best-of.** The recency-weighted average uses all of the last 5 attempts, so
  one lucky attempt can't hide weaker ones. Older results fade gradually instead of
  disappearing.
- **No easy mode.** Quizzes, challenges and interviews are generated fresh by
  the AI each time, always at intermediate interview level. You can't choose an
  easier difficulty.
- **Stopping doesn't help.** Stopping an interview that is going badly leaves
  your score unchanged, but it also earns nothing.
- **Multi-topic interviews score each topic.** The evaluator gives a separate
  score for every topic covered, so a strong topic can't carry a weak one.
- **Categories stay separate.** Quiz and interview scores are never mixed
  within a topic; they only meet in the weighted track score.

## Interviews

An interview asks 6 questions per topic (at most 12 for a multi-topic interview).
The evaluator scores 7 competencies from 0–100:

1. Technical accuracy
2. Conceptual understanding
3. Depth of explanation
4. Practical application
5. Problem-solving ability
6. Understanding of internal implementation
7. Ability to explain technical trade-offs

The **interview score** (shown on the interview, and used for readiness) is the
plain average of the 7.

What an interview adds to each topic's **interview category** score:

- **Single-topic interview:** the topic gets the interview score (the
  competency average).
- **Multi-topic interview:** the evaluator must also give a separate 0–100
  score for **every** topic covered (`topic_scores`, also returned on each
  interview in the API), and each topic gets its own score. If any topic is
  missing, the evaluation is rejected and can be retried; the interview score is
  never used as a fallback, so a strong topic can't carry a weak one.

Verdict of one interview (API `readiness`):

| Interview score | Verdict | API value | Setting |
|---|---|---|---|
| 80 or more | Strong | `ready` | `INTERVIEW_READY_THRESHOLD` |
| 70 to just below 80 | Close | `almost_ready` | `INTERVIEW_ALMOST_READY_THRESHOLD` |
| Below 70 | Keep practicing | `not_ready` | |

You can start an interview for a topic once its quiz is passed, even if
later topics are still locked.

## Topic statuses

Each topic has one status, from lowest to highest (API value in brackets). Topics
unlock in order, and a locked topic is fully locked: no lesson, no "mark as read",
no quiz, practice or interview. The app shows it as **Locked** and names the topic
to complete first.

| Status | Meaning |
|---|---|
| Not started (`not_started`) | Nothing done yet |
| Read (`learned`) | You marked the lesson as read |
| Complete (`assessment_passed`) | A quiz scored at least **90%**. The exact score is compared, so 89.96% fails; the app shows it as 89.9%, never as a rounded 90%. This completes the topic and unlocks the next topic in its module. A module unlocks when all of its prerequisite modules are complete (see [ADDING_A_LANGUAGE.md](ADDING_A_LANGUAGE.md#prerequisites-and-unlocking)) |
| Interviewed (`interview_attempted`) | At least one completed interview, but the interview score is below 80 |
| Interview-ready (`interview_ready`) | Quiz passed and interview score of at least **80** |

A topic is listed under **Needs work** when its quiz hasn't been
passed after an attempt, or its interview or coding (practice) score is below **70**.

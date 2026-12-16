# How scores work

Every language is scored on its own. A JavaScript result never affects a Python
score, and the other way round. All numbers are percentages (0–100). The defaults
below can be changed in `backend/.env` (see `backend/.env.example`).

The code is in `backend/app/services/scoring.py` (the formulas) and
`backend/app/services/progress.py` (statuses and weak areas).

## The three categories

| Category | Where scores come from | One attempt's score |
|---|---|---|
| **Assessments** | Topic assessments | Average of the question scores: multiple choice is 0 or 1, short answers are graded 0–1 by the AI against a rubric |
| **Interviews** | Concept interviews | One score per concept: the average of the 7 competency scores for a single-concept interview, the evaluator's per-concept score for a multi-concept one (see [Interviews](#interviews)) |
| **Coding** | Coding challenges | Tests passed ÷ tests total |

Only **completed** attempts count:

- An assessment counts once it is submitted and graded.
- A challenge counts once it is submitted.
- An interview counts only after its last question is answered and the evaluation
  is produced.
- **Abandoned attempts never count**, though they stay in the history. You can
  abandon an assessment, challenge or interview yourself; starting a new
  assessment or challenge for a topic automatically abandons the unfinished one.
- Every retry is stored as a **separate attempt**. Nothing is overwritten.
- If the AI fails to grade every short answer, or fails to score every interview
  competency (or every concept), nothing is counted as 0: the attempt stays in
  progress and you can retry (resubmit the assessment, or continue the interview).
- Attempts for a topic that has since been removed from the curriculum are ignored.

## Step 1: a concept's score in a category

For each concept (topic), the latest **5** completed attempts in that category are
combined into a **recency-weighted average**. The newest attempt has weight 1, the
one before it 0.7, then 0.49, and so on (each older attempt is worth 0.7 of the next
newer one):

```
score = Σ (0.7^i × attempt_i) / Σ 0.7^i      i = 0 for the newest attempt
```

Example: attempts 50 (newest) and 85 give (50 + 0.7 × 85) / 1.7 = 64.4.

## Step 2: a category's score

The plain average of the concept scores of every concept with at least one
completed attempt in that category. Concepts with no attempts are not included.

## Step 3: the overall language score

| Category | Weight |
|---|---:|
| Assessments | 35% |
| Interviews | 35% |
| Coding | 30% |

The overall score is the weighted average of the categories **that have data**. If
a category has no completed attempts yet, it is left out and the remaining weights
are scaled up to add to 100%. A missing category is **never counted as 0 and never
as 100**.

Example: assessments 100 and interviews 50, with no coding yet. The weights become
50% and 50%, so the overall score is 75.

Each category's **contribution** (its effective weight × its score) is shown
separately, and the contributions add up to the overall score.

### Provisional scores

The overall score is marked **provisional** while any category has no data, or has
fewer than **3** evaluated concepts. The reasons are listed alongside the score.
With no completed attempts at all, there is no overall score (it shows as empty,
not 0% or 100%).

## Why scores can't be inflated

- **No best-of.** The recency-weighted average uses all of the last 5 attempts, so
  one lucky attempt can't hide weaker ones. Older results fade gradually instead of
  disappearing.
- **No easy mode.** Assessments, challenges and interviews are generated fresh by
  the AI each time, always at intermediate interview level. You can't choose an
  easier difficulty.
- **Abandoning doesn't help.** Abandoning an interview that is going badly leaves
  your score unchanged, but it also earns nothing.
- **Multi-concept interviews score each concept.** The evaluator gives a separate
  score for every concept covered, so a strong concept can't carry a weak one.
- **Categories stay separate.** Assessment and interview scores are never mixed
  within a concept; they only meet in the weighted overall score.

## Interviews

An interview asks 6 questions per concept (at most 12 for multi-concept practice).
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

What an interview adds to each concept's **interview category** score:

- **Single-concept interview:** the concept gets the interview score (the
  competency average).
- **Multi-concept interview:** the evaluator must also give a separate 0–100
  score for **every** concept covered (`topic_scores`), and each concept gets its
  own score. If any concept is missing, the evaluation is rejected and can be
  retried; the interview score is never used as a fallback, so a strong concept
  can't carry a weak one.

Readiness of one interview:

| Interview score | Readiness | Setting |
|---|---|---|
| 80 or more | Ready | `INTERVIEW_READY_THRESHOLD` |
| 70 to just below 80 | Almost ready | `INTERVIEW_ALMOST_READY_THRESHOLD` |
| Below 70 | Not ready | |

You can start an interview for a concept once its assessment is passed, even if
later topics are still locked.

## Concept mastery statuses

Each concept has one status, from lowest to highest:

| Status | Meaning |
|---|---|
| Not started | Nothing done yet |
| Learned | You marked the lesson as learned |
| Assessment passed | An assessment scored at least **90%** (the exact score is compared, so 89.96% fails even though it is shown rounded as 90.0%). This completes the topic and unlocks the next topic in its module. A module unlocks when all of its prerequisite modules are complete (see [ADDING_A_LANGUAGE.md](ADDING_A_LANGUAGE.md#prerequisites-and-unlocking)) |
| Interview attempted | At least one completed interview, but the interview score is below 80 |
| Interview ready | Assessment passed and interview score of at least **80** |

A concept is flagged as **needing improvement** when its assessment hasn't been
passed after an attempt, or its interview or coding score is below **70**.

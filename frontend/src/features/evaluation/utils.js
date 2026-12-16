import { LOCKED_STATUS } from './constants';

// Display status of a topic (concept payload): its mastery status, or LOCKED_STATUS while its quiz is
// locked and nothing has been done on it yet. The lesson of a locked topic can still be read.
export const topicDisplayStatus = (concept) =>
  !concept.unlocked && concept.status === 'not_started' ? LOCKED_STATUS : concept.status;

// A category weight (0-1) as a percentage: 0.35 -> "35%".
export const formatWeight = (weight) => `${Math.round(weight * 100)}%`;

// "quizzes (35%), interviews (35%) and coding (30%)" from an evaluation's categories (their default
// weights), for explanations of the track score.
export function describeCategoryWeights(categories, labels) {
  const parts = categories.map(
    (category) =>
      `${(labels[category.category] ?? category.category).toLowerCase()} (${formatWeight(category.weight)})`,
  );
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '');
}

// What to do to add a category's first score.
const FIRST_SCORE_ACTIONS = {
  assessments: 'Pass a quiz to add your quiz score.',
  interviews: 'Take an interview on a completed topic to add your interview score.',
  coding: 'Try a coding challenge to add your coding score.',
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
// Scores this far apart or more are worth pointing out as strongest and weakest.
const NOTABLE_GAP = 10;

// A plain-language summary of an evaluation, written from its categories (no AI): the strongest and
// weakest category and the most useful missing input. `labels` maps category ids to UI names.
// Returns null when there is no score yet.
export function summarizeEvaluation(evaluation, labels) {
  if (evaluation.overall === null || evaluation.overall === undefined) return null;
  const name = (category) => labels[category.category] ?? category.category;
  const describe = (category) => `${name(category).toLowerCase()} (${Math.round(category.score)}%)`;
  const scored = evaluation.categories.filter((category) => category.score !== null);
  const missing = evaluation.categories.filter((category) => category.score === null);
  const sentences = [];

  if (scored.length === 1) {
    sentences.push(`So far only ${describe(scored[0])} count${name(scored[0]).endsWith('s') ? '' : 's'}.`);
  } else {
    const byScore = scored.toSorted((first, second) => second.score - first.score);
    const [best, worst] = [byScore[0], byScore.at(-1)];
    if (best.score - worst.score >= NOTABLE_GAP) {
      sentences.push(`You're strongest in ${describe(best)}.`);
      sentences.push(
        `${capitalize(describe(worst))} ${name(worst).endsWith('s') ? 'are' : 'is'} pulling your score down.`,
      );
    } else {
      sentences.push('Your scores are even across categories.');
    }
  }
  const firstMissing = missing.find((category) => FIRST_SCORE_ACTIONS[category.category]);
  if (firstMissing) sentences.push(FIRST_SCORE_ACTIONS[firstMissing.category]);
  return sentences.join(' ');
}

// Why the score is an early estimate, one line per category: "Interviews: 1 topic so far".
export function earlyEstimateDetails(evaluation, labels) {
  return evaluation.categories.map((category) => {
    const label = labels[category.category] ?? category.category;
    if (category.score === null) return `${label}: nothing yet`;
    const topics = category.concepts_evaluated;
    return `${label}: ${topics} topic${topics === 1 ? '' : 's'} so far`;
  });
}

// UI wording for the backend's "needs improvement" reasons (ConceptOut.needs_improvement); unknown
// reasons are shown as sent.
const NEEDS_WORK_REASON_LABELS = {
  'Assessment not passed yet': 'Quiz not passed yet',
  'Low interview score': 'Low interview score',
  'Low coding score': 'Low coding score',
};

export const needsWorkReasons = (concept) =>
  concept.needs_improvement.map((reason) => NEEDS_WORK_REASON_LABELS[reason] ?? reason);

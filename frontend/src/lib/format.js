// Display formatting shared by all features.

export function formatPercent(value) {
  return value === null || value === undefined ? '—' : `${Math.round(value)}%`;
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

// Score that counts as good when there is no specific pass mark.
export const DEFAULT_GOOD_SCORE = 80;
// How far below the good score a score is still "fair" rather than poor.
const FAIR_SCORE_RANGE = 20;

// Maps a 0-100 score to a StatusBadge tone: success at or above `goodScore`, warning up to
// FAIR_SCORE_RANGE points below it, danger further below, and neutral when there is no score.
// Pass the relevant pass mark (e.g. the language's `pass_threshold`) so a failed attempt is never green.
export function scoreTone(score, goodScore = DEFAULT_GOOD_SCORE) {
  if (score === null || score === undefined) return 'neutral';
  if (score >= goodScore) return 'success';
  if (score >= goodScore - FAIR_SCORE_RANGE) return 'warning';
  return 'danger';
}

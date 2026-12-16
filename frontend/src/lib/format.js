// Display formatting shared by all features.

export function formatPercent(value) {
  return value === null || value === undefined ? '—' : `${Math.round(value)}%`;
}

// A score shown against a pass mark: rounded like formatPercent, except that a score just below the mark
// keeps one decimal (rounded down), so 89.96 against 90 reads "89.9%" and never looks like a pass.
export function formatScoreAgainst(score, threshold) {
  if (score === null || score === undefined) return '—';
  if (threshold !== null && threshold !== undefined && score < threshold && Math.round(score) >= threshold) {
    return `${(Math.floor(score * 10) / 10).toFixed(1)}%`;
  }
  return formatPercent(score);
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

// Score that counts as good when there is no specific pass mark.
export const DEFAULT_GOOD_SCORE = 80;
// How far below the good score a score is still "fair" rather than poor.
const FAIR_SCORE_RANGE = 20;

// Maps a 0-100 score to a StatusBadge tone (components/common/tones.js): success at or above `goodScore`,
// caution up to FAIR_SCORE_RANGE points below it, attention further below, and neutral when there is
// no score. Low scores use the track color, never red.
// Pass the relevant pass mark (e.g. the language's `pass_threshold`) so a failed attempt is never green.
export function scoreTone(score, goodScore = DEFAULT_GOOD_SCORE) {
  if (score === null || score === undefined) return 'neutral';
  if (score >= goodScore) return 'success';
  if (score >= goodScore - FAIR_SCORE_RANGE) return 'caution';
  return 'attention';
}

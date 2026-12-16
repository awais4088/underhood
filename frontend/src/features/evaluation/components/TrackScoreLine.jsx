import { formatPercent } from '@/lib/format';
import { categoryLabels } from '../utils';
import { EarlyEstimateBadge } from './EarlyEstimateBadge';

// The track score of a track summary in one line (home cards). Renders nothing until there is a score.
export function TrackScoreLine({ language }) {
  const { evaluation } = language;
  if (evaluation.overall === null) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="text-muted-foreground">Track score</span>
      <span className="text-lg font-semibold tabular-nums">{formatPercent(evaluation.overall)}</span>
      <EarlyEstimateBadge evaluation={evaluation} labels={categoryLabels(language.kind)} />
    </p>
  );
}

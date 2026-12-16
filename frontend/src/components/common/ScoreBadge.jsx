import { Badge } from '@/components/ui/badge';
import { DEFAULT_GOOD_SCORE, formatScoreAgainst, scoreTone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { TONE_BADGE_CLASSES } from './tones';

// A 0-100 score, colored by how it compares with `goodScore` (e.g. the pass mark); a score just under
// it keeps one decimal. Without a score it renders nothing, unless `showEmpty` (then "—").
export function ScoreBadge({ score, label, goodScore = DEFAULT_GOOD_SCORE, showEmpty = false, className }) {
  if ((score === null || score === undefined) && !showEmpty) return null;
  return (
    <Badge
      variant="outline"
      className={cn(TONE_BADGE_CLASSES[scoreTone(score, goodScore)], 'tabular-nums', className)}
    >
      {label && <span className="font-normal">{label}</span>}
      {formatScoreAgainst(score, goodScore)}
    </Badge>
  );
}

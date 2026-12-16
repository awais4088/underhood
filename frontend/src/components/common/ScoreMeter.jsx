import { Progress } from '@/components/ui/progress';
import { formatPercent } from '@/lib/format';

// A labelled horizontal bar for a 0-100 score, in the track's accent color.
export function ScoreMeter({ label, score, hint }) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">{formatPercent(score)}</span>
      </div>
      <Progress
        value={score ?? 0}
        aria-label={label}
        className="bg-track/15 [&>[data-slot=progress-indicator]]:bg-track"
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

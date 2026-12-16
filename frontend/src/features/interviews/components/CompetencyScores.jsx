import { Progress } from '@/components/ui/progress';
import { formatPercent } from '@/lib/format';
import { COMPETENCY_LABELS } from '../constants';

// The 7 competency scores of an interview report as a compact list of bars.
export function CompetencyScores({ competencies }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {Object.entries(competencies).map(([competency, score]) => {
        const label = COMPETENCY_LABELS[competency] ?? competency;
        return (
          <div
            key={competency}
            className="grid grid-cols-[minmax(0,1fr)_5rem_2.5rem] items-center gap-2 text-sm"
          >
            <dt className="truncate">{label}</dt>
            <dd className="contents">
              <Progress
                value={score ?? 0}
                aria-label={label}
                className="h-1.5 bg-track/15 [&>[data-slot=progress-indicator]]:bg-track"
              />
              <span className="text-right text-muted-foreground tabular-nums">{formatPercent(score)}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

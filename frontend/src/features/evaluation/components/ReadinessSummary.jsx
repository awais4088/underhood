import { TONE_TEXT_CLASSES } from '@/components/common/tones';
import { cn } from '@/lib/utils';

const READINESS_ITEMS = [
  { key: 'interview_ready', label: 'Interview ready', tone: 'success' },
  { key: 'interview_attempted', label: 'Interviewed, not ready yet', tone: 'warning' },
  { key: 'awaiting_interview', label: 'Awaiting an interview', tone: 'info' },
  { key: 'needs_improvement', label: 'Need improvement', tone: 'danger' },
];

// How many topics are in each interview-readiness state, as a compact 2×2 grid of counts.
export function ReadinessSummary({ readiness }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5">
      {READINESS_ITEMS.map((item) => (
        <div key={item.key} className="flex items-baseline gap-2">
          <dd
            className={cn(
              'order-first text-lg font-semibold tabular-nums',
              readiness[item.key] > 0 ? TONE_TEXT_CLASSES[item.tone] : 'text-muted-foreground',
            )}
          >
            {readiness[item.key]}
          </dd>
          <dt className="text-xs leading-tight text-muted-foreground">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}

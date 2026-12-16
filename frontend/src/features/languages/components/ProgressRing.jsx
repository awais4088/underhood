import { formatPercent } from '@/lib/format';

const SIZE = 56;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// A ring in the track color showing a percentage, with the number in the middle. `label` names it for
// screen readers ("Progress").
export function ProgressRing({ percent, label }) {
  const clamped = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div className="relative size-14 shrink-0" role="img" aria-label={`${label}: ${formatPercent(clamped)}`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-muted"
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - clamped / 100)}
          className="stroke-track transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums"
      >
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

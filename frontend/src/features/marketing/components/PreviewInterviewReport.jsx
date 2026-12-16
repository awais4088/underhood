import { BadgeCheck } from 'lucide-react';
import { PREVIEW } from '../constants';

// The hero's floating interview report: verdict, score and competency bars. Decorative; hidden on
// small screens, where it would cover the preview.
export function PreviewInterviewReport({ color }) {
  const { report } = PREVIEW;
  return (
    <div className="absolute -right-4 -bottom-10 hidden w-64 rounded-2xl border bg-card/95 p-4 shadow-2xl shadow-black/15 backdrop-blur motion-safe:animate-float lg:block xl:-right-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Interview report</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-semibold">
            <BadgeCheck className="size-4 text-emerald-700 dark:text-emerald-300" /> {report.verdict}
          </p>
        </div>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{report.score}</p>
      </div>
      <ul className="mt-3 space-y-2">
        {report.scores.map((score) => (
          <li key={score.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{score.label}</span>
              <span className="tabular-nums">{score.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${score.value}%`, backgroundColor: color }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-lg bg-success/10 px-2 py-1 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
        Topic is interview-ready
      </p>
    </div>
  );
}

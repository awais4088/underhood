import { BookOpen, Check, ClipboardCheck, Code2, MessagesSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PASS_MARK_LABEL } from '../constants';

const STEPS = [
  { icon: BookOpen, label: 'Read', state: 'done' },
  { icon: ClipboardCheck, label: 'Quiz', state: 'done', detail: '94%' },
  { icon: Code2, label: 'Practice', state: 'done', detail: '5/5' },
  { icon: MessagesSquare, label: 'Interview', state: 'current' },
];

// The hero's copy of the topic path: three steps done, the interview next. Decorative.
export function PreviewStepTracker({ color }) {
  return (
    <div className="space-y-2">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((step) => (
          <li
            key={step.label}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-lg border px-1 py-2.5 text-center text-xs',
              step.state === 'current' && 'border-2 bg-background',
            )}
            style={step.state === 'current' ? { borderColor: color } : undefined}
          >
            <span
              className={cn(
                'flex size-7 items-center justify-center rounded-full',
                step.state === 'done'
                  ? 'bg-success/15 text-emerald-700 dark:text-emerald-300'
                  : 'text-foreground',
              )}
            >
              {step.state === 'done' ? <Check className="size-4" /> : <step.icon className="size-4" />}
            </span>
            <span className="font-medium">{step.label}</span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {step.detail ?? (step.state === 'current' ? 'Next' : ' ')}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted-foreground">Quiz complete at {PASS_MARK_LABEL} or more</p>
    </div>
  );
}

import { Check, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEP_LABELS = { read: 'Read', quiz: 'Quiz', practice: 'Practice', interview: 'Interview' };
const STATE_LABELS = {
  done: 'done',
  current: 'next',
  todo: 'to do',
  optional: 'optional',
  locked: 'locked',
};

// A topic's steps as small pills (Read, Quiz, Practice, Interview): done ones checked, the current one
// outlined in the track color. `steps` comes from topicNextStep.
export function ResumeTopicSteps({ steps }) {
  const order = ['read', 'quiz', 'practice', 'interview'].filter((key) => steps[key]);
  return (
    <ol className="flex flex-wrap gap-2 pt-1">
      {order.map((key) => {
        const state = steps[key];
        return (
          <li
            key={key}
            className={cn(
              'flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium',
              state === 'done' && 'border-transparent bg-track/15 text-track-ink',
              state === 'current' && 'border-track bg-background text-foreground ring-2 ring-track/25',
              (state === 'todo' || state === 'optional' || state === 'locked') && 'text-muted-foreground',
            )}
          >
            {state === 'done' && <Check className="size-3.5" aria-hidden />}
            {state === 'locked' && <Lock className="size-3" aria-hidden />}
            {state === 'current' && (
              <span aria-hidden className="size-1.5 rounded-full bg-track motion-safe:animate-pulse" />
            )}
            {STEP_LABELS[key]}
            <span className="sr-only">: {STATE_LABELS[state]}</span>
          </li>
        );
      })}
    </ol>
  );
}

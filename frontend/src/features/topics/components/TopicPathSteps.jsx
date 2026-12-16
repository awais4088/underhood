import { Check, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TOPIC_TABS } from '../constants';

const STEPS = [
  { key: 'read', label: 'Read', tab: TOPIC_TABS.LESSON },
  { key: 'quiz', label: 'Quiz', tab: TOPIC_TABS.QUIZ },
  { key: 'practice', label: 'Practice', tab: TOPIC_TABS.PRACTICE },
  { key: 'interview', label: 'Interview', tab: TOPIC_TABS.INTERVIEW },
];

const STATE_LABELS = {
  done: 'done',
  current: 'next step',
  todo: 'to do',
  optional: 'optional',
  locked: 'locked',
};

function StepMarker({ state, number }) {
  const base =
    'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums';
  if (state === 'done') {
    return (
      <span className={cn(base, 'bg-success/15 text-success')}>
        <Check className="size-3.5" aria-hidden />
      </span>
    );
  }
  if (state === 'locked') {
    return (
      <span className={cn(base, 'bg-muted text-muted-foreground')}>
        <Lock className="size-3" aria-hidden />
      </span>
    );
  }
  return (
    <span
      className={cn(
        base,
        state === 'current' ? 'bg-track text-track-foreground' : 'border text-muted-foreground',
      )}
    >
      {number}
    </span>
  );
}

// The steps of a topic (Read, Quiz, Practice, Interview; Practice only when `steps` has it, i.e. for
// hands-on topics) with their state and a short detail (`details[key]`). Each step opens its tab.
export function TopicPathSteps({ steps, details, activeTab, onOpenTab }) {
  const visibleSteps = STEPS.filter((step) => step.key in steps);
  return (
    <ol
      className={cn(
        'grid grid-cols-2 gap-1',
        visibleSteps.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
      )}
      aria-label="Steps of this topic"
    >
      {visibleSteps.map((step, index) => {
        const state = steps[step.key];
        return (
          <li key={step.key}>
            <button
              type="button"
              onClick={() => onOpenTab(step.tab)}
              aria-current={activeTab === step.tab ? 'step' : undefined}
              className={cn(
                'flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
                activeTab === step.tab && 'bg-accent/60',
              )}
            >
              <StepMarker state={state} number={index + 1} />
              <span className="min-w-0 leading-tight">
                <span
                  className={cn('block text-sm font-medium', state === 'locked' && 'text-muted-foreground')}
                >
                  {step.label}
                  <span className="sr-only">: {STATE_LABELS[state]}</span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">{details[step.key]}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

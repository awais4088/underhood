import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  Code2,
  MessagesSquare,
  Route,
} from 'lucide-react';
import { LogoMark } from '@/components/brand/LogoMark';
import { cn } from '@/lib/utils';
import { PERSONAL_PATH_SECTION as EXAMPLE } from '../constants';

const STEP_ICONS = [BookOpen, ClipboardCheck, Code2, MessagesSquare];

// The example flow: what the learner says → the path it becomes → the steps of one topic. Three cards
// joined by arrows (down on small screens). `color` is the example track's color.
export function PathExampleFlow({ color }) {
  return (
    <div className="mx-auto mt-14 grid max-w-5xl items-center gap-3 lg:grid-cols-[1fr_auto_1.15fr_auto_0.9fr] lg:gap-4">
      <FlowCard label="1 · You tell us">
        <p className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-sm leading-relaxed text-brand-foreground shadow-sm">
          {EXAMPLE.persona}
        </p>
        <div className="flex items-start gap-2">
          <LogoMark className="size-7 rounded-lg ring-1 ring-border" />
          <p className="rounded-2xl rounded-tl-md border bg-background px-3.5 py-2.5 text-sm leading-relaxed">
            {EXAMPLE.reply}
          </p>
        </div>
      </FlowCard>
      <Connector />
      <FlowCard label="2 · You get your path" highlighted color={color}>
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: color }}
          >
            <Route className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Your {EXAMPLE.track} path</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {EXAMPLE.topicCount} of {EXAMPLE.fullTopicCount} topics, {EXAMPLE.pickedFor}
            </p>
          </div>
        </div>
        <ol className="space-y-1.5">
          {EXAMPLE.stages.map((stage, index) => (
            <li
              key={stage.title}
              className="flex items-center gap-2.5 rounded-lg bg-background/70 px-2.5 py-1.5 text-sm"
            >
              <span
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums"
                style={{ backgroundColor: `color-mix(in oklab, ${color} 22%, transparent)` }}
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{stage.title}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{stage.topics}</span>
            </li>
          ))}
        </ol>
      </FlowCard>
      <Connector />
      <FlowCard label="3 · You prove it">
        <p className="text-sm font-semibold">{EXAMPLE.topic}</p>
        <ol className="space-y-2">
          {EXAMPLE.steps.map((step, index) => {
            const Icon = STEP_ICONS[index];
            const isNext = index === EXAMPLE.steps.length - 1;
            return (
              <li
                key={step.label}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm',
                  isNext && 'bg-brand/10 ring-1 ring-brand/40',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-lg',
                    isNext ? 'bg-background' : 'bg-success/15 text-emerald-700 dark:text-emerald-300',
                  )}
                >
                  {isNext ? (
                    <Icon className="size-3.5 text-brand-ink" aria-hidden />
                  ) : (
                    <Check className="size-3.5" aria-hidden />
                  )}
                </span>
                <span className="flex-1 font-medium">{step.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{step.detail}</span>
              </li>
            );
          })}
        </ol>
      </FlowCard>
    </div>
  );
}

function FlowCard({ label, highlighted = false, color, children }) {
  return (
    <figure
      className={cn(
        'relative h-full space-y-4 rounded-2xl border bg-card p-5 shadow-sm',
        highlighted && 'shadow-xl shadow-black/5 ring-1 dark:shadow-black/30',
      )}
      style={
        highlighted ? { '--tw-ring-color': `color-mix(in oklab, ${color} 45%, transparent)` } : undefined
      }
    >
      <figcaption className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        {label}
        <span className="rounded-full border px-2 py-0.5 text-[11px]">{EXAMPLE.exampleLabel}</span>
      </figcaption>
      {children}
    </figure>
  );
}

function Connector() {
  return (
    <div aria-hidden className="flex justify-center text-muted-foreground/70">
      <ArrowDown className="size-5 lg:hidden" />
      <ArrowRight className="hidden size-5 lg:block" />
    </div>
  );
}

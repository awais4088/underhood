import { BookOpen, ChevronRight, ClipboardCheck, Code2, MessagesSquare, X } from 'lucide-react';
import { Fragment } from 'react';
import { Button } from '@/components/ui/button';
import { formatPercent } from '@/lib/format';

// "How Underhood works" on Home, as one compact row of the four steps of every topic, until dismissed.
// The full guide stays in the header's "How it works" sheet. `language` is any track summary (its pass
// mark and interview-ready mark are the same for every track's copy here).
export function HowItWorksStrip({ language, onDismiss }) {
  const steps = [
    { icon: BookOpen, title: 'Read', text: 'A focused lesson' },
    { icon: ClipboardCheck, title: 'Quiz', text: `${formatPercent(language.pass_threshold)} to complete` },
    { icon: Code2, title: 'Practice', text: 'Runs in your browser' },
    { icon: MessagesSquare, title: 'Interview', text: 'Scored by the AI' },
  ];

  return (
    <section
      aria-labelledby="how-it-works-strip"
      className="relative rounded-2xl border bg-card/60 px-4 py-4 shadow-xs backdrop-blur sm:px-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="how-it-works-strip" className="text-sm font-semibold">
          How every topic works
        </h2>
        <Button variant="ghost" size="icon-sm" onClick={onDismiss} aria-label="Hide this guide">
          <X />
        </Button>
      </div>
      <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 md:flex md:items-center md:gap-2">
        {steps.map((step, index) => (
          <Fragment key={step.title}>
            {index > 0 && (
              <ChevronRight
                aria-hidden
                className="hidden size-4 shrink-0 text-muted-foreground/60 md:block"
              />
            )}
            <li className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/12 text-brand-ink">
                <step.icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-medium">{step.title}</span>
                <span className="block text-xs text-muted-foreground md:truncate">{step.text}</span>
              </span>
            </li>
          </Fragment>
        ))}
      </ol>
    </section>
  );
}

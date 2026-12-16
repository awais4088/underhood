import { BookOpen, ClipboardCheck, Code2, MessagesSquare, UserRound } from 'lucide-react';
import { HOW_IT_WORKS, SECTION_IDS } from '../constants';
import { SectionHeading } from './SectionHeading';

const STEP_ICONS = [UserRound, BookOpen, ClipboardCheck, Code2, MessagesSquare];

// Tell us about you → Read → Pass the quiz → Practice → Interview, as numbered cards joined by a line.
export function HowItWorksSection() {
  return (
    <section
      id={SECTION_IDS.howItWorks}
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-16 border-t bg-muted/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="how-it-works-heading"
          eyebrow={HOW_IT_WORKS.eyebrow}
          title={HOW_IT_WORKS.title}
          description={HOW_IT_WORKS.description}
        />
        <ol className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <div
            aria-hidden
            className="absolute top-12 right-[10%] left-[10%] hidden h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent lg:block"
          />
          {HOW_IT_WORKS.steps.map((step, index) => {
            const Icon = STEP_ICONS[index];
            return (
              <li key={step.title} className="relative rounded-2xl border bg-card p-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="flex size-14 items-center justify-center rounded-2xl border bg-background shadow-sm">
                    <Icon className="size-6 text-brand-ink" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-muted-foreground tabular-nums">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

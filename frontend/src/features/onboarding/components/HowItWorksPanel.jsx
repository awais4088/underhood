import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { groupTracksByKind } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { HowItWorksSteps } from './HowItWorksSteps';

// "How Underhood works" at the top of the home page on a first visit: the loop, the scoring in one line,
// and a way to start each track. Dismissible; the header's "How it works" button shows it again.
export function HowItWorksPanel({ languages, onDismiss }) {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="relative space-y-4 rounded-xl border bg-muted/40 p-5"
    >
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-3 right-3"
        onClick={onDismiss}
        aria-label="Hide this guide"
      >
        <X />
      </Button>
      <div className="space-y-1 pr-8">
        <h2 id="how-it-works-heading" className="text-lg font-semibold">
          How Underhood works
        </h2>
        <p className="text-sm text-muted-foreground">
          Pick a track: a programming language or an engineering skill. Each track is a complete course,
          scored on its own. Every topic follows the same steps:
        </p>
      </div>
      <HowItWorksSteps language={languages[0]} />
      <div className="flex flex-wrap items-center gap-2">
        {groupTracksByKind(languages)
          .flatMap((group) => group.tracks)
          .map((language) => (
            <Button key={language.id} asChild variant="outline">
              <Link to={routes.track(language.id)} onClick={onDismiss}>
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: language.color }}
                  aria-hidden
                />
                Start with {language.name} <ArrowRight aria-hidden />
              </Link>
            </Button>
          ))}
        <Button variant="ghost" onClick={onDismiss}>
          Got it
        </Button>
      </div>
    </section>
  );
}

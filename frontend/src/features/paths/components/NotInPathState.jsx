import { Link } from 'react-router-dom';
import { ArrowLeft, Route } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

// A topic outside the learner's personal path (an old link, or a topic shared by someone else): says so
// kindly and leads back to the path. The full curriculum stays with the team's view.
export function NotInPathState({ languageId }) {
  return (
    <section
      aria-labelledby="not-in-path-heading"
      className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-14 text-center motion-safe:animate-rise"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-track/12">
        <Route className="size-6 text-track-ink" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 id="not-in-path-heading" className="text-xl font-semibold tracking-tight">
          This topic isn't on your path
        </h1>
        <p className="text-pretty text-muted-foreground">
          Your learning path in this track covers the topics picked for your goal and level, and this one
          isn't among them. Everything you need is on your path.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link to={routes.track(languageId)}>
          <ArrowLeft aria-hidden /> Back to your path
        </Link>
      </Button>
    </section>
  );
}

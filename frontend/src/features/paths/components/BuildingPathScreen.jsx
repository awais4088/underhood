import { Route, Sparkles } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { TrackMonogram } from '@/features/languages/components/TrackMonogram';
import { cn } from '@/lib/utils';
import { BUILDING_PATH_MESSAGE_MS, BUILDING_PATH_MESSAGES } from '../constants';
import { useRotatingIndex } from '../hooks';

const STAGE_WIDTHS = ['w-10/12', 'w-8/12', 'w-11/12', 'w-7/12'];

// Shown the first time a learner opens a track while the AI builds their path (10 to 30 s): the track's
// badge in a soft pulse, stage placeholders filling in, and short messages about what is happening. No
// percentages, since we can't know them. With `error`, the build failed: the error and "Try again".
export function BuildingPathScreen({ language, error, onRetry }) {
  const messageIndex = useRotatingIndex(BUILDING_PATH_MESSAGES.length, BUILDING_PATH_MESSAGE_MS);
  const isFailed = Boolean(error);

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader isTrackPage />
      <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 size-[36rem] -translate-1/2 rounded-full bg-track/15 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_55%_50%_at_50%_50%,black,transparent)] bg-[size:22px_22px]" />
        </div>
        <section
          aria-labelledby="building-path-heading"
          className="w-full max-w-md space-y-8 text-center motion-safe:animate-rise"
        >
          <div className="relative mx-auto flex size-20 items-center justify-center">
            {!isFailed && (
              <span
                aria-hidden
                className="absolute inset-0 rounded-2xl bg-track/30 motion-safe:animate-ping motion-safe:[animation-duration:2.4s]"
              />
            )}
            <TrackMonogram name={language.name} className="relative size-16 text-xl" />
          </div>
          <div className="space-y-2">
            <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-track-ink">
              <Route className="size-4" aria-hidden /> {language.name}
            </p>
            <h1 id="building-path-heading" className="text-3xl font-semibold tracking-tight text-balance">
              Building your learning path
            </h1>
            <p className="text-pretty text-muted-foreground">
              We're choosing the topics in this track that fit what you told us. It usually takes 10 to 30
              seconds, and only happens once.
            </p>
          </div>
          {isFailed ? (
            <div className="text-left">
              <ErrorBanner error={error} title="Couldn't build your path" onRetry={onRetry} />
            </div>
          ) : (
            <>
              <StagePlaceholders />
              <p
                role="status"
                aria-live="polite"
                className="flex min-h-6 items-center justify-center gap-2 font-medium"
              >
                <Sparkles className="size-4 shrink-0 text-track-ink" aria-hidden />
                <span key={messageIndex} className="motion-safe:animate-rise">
                  {BUILDING_PATH_MESSAGES[messageIndex]}
                </span>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

// Four stage rows that shimmer in one after another, like a path being laid out. Decorative.
function StagePlaceholders() {
  return (
    <ol
      aria-hidden
      className="space-y-2.5 rounded-2xl border bg-card/80 p-4 text-left shadow-sm backdrop-blur"
    >
      {STAGE_WIDTHS.map((width, index) => (
        <li
          key={width}
          className="flex items-center gap-3 motion-safe:animate-pulse"
          style={{ animationDelay: `${index * 300}ms` }}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-track/15 text-xs font-semibold text-track-ink tabular-nums">
            {index + 1}
          </span>
          <span className="flex-1 space-y-1.5">
            <span className={cn('block h-2.5 rounded-full bg-track/25', width)} />
            <span className="block h-2 w-5/12 rounded-full bg-muted" />
          </span>
        </li>
      ))}
    </ol>
  );
}

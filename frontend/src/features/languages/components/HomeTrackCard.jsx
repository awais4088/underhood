import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { Button } from '@/components/ui/button';
import { TrackScoreLine } from '@/features/evaluation/components/TrackScoreLine';
import { isPersonalPath } from '@/features/paths/utils';
import { routes } from '@/lib/routes';
import { trackThemeStyle } from '@/lib/trackTheme';
import { ProgressRing } from './ProgressRing';
import { TrackMonogram } from './TrackMonogram';

// One track on Home: a header tinted with the track's color, its badge, name and tagline, size, progress
// ring, track score (once there is one) and one button: start, continue, or interviews when all is done.
// `handsOnCount` comes from the public catalog (the track list doesn't carry it); left out when unknown.
export function HomeTrackCard({ language, handsOnCount }) {
  const { theme } = useTheme();
  const { next_topic: nextTopic } = language;
  const hasStarted = language.completed_topics > 0 || language.learned_topics > 0;
  const hasPath = isPersonalPath(language);

  return (
    <article
      style={trackThemeStyle(language.color, theme)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-all duration-300 focus-within:ring-2 focus-within:ring-track/60 hover:border-track/40 hover:shadow-lg motion-safe:hover:-translate-y-0.5"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-track/15 to-transparent"
      />
      <div
        aria-hidden
        className="absolute -top-16 -right-16 size-44 rounded-full bg-track opacity-15 blur-3xl transition-opacity group-hover:opacity-25"
      />
      <div className="relative flex flex-1 flex-col gap-5 p-6">
        <div className="flex items-start gap-4">
          <TrackMonogram name={language.name} />
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold tracking-tight">
              <Link
                to={routes.track(language.id)}
                className="outline-none hover:underline focus-visible:underline"
              >
                {language.name}
              </Link>
            </h3>
            {language.track_name && (
              <p className="text-sm font-medium text-track-ink">{language.track_name}</p>
            )}
          </div>
          <ProgressRing percent={language.progress_percent} label="Progress" />
        </div>
        <p className="text-pretty text-muted-foreground">{language.tagline}</p>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <TrackStat value={language.module_count} label={hasPath ? 'stages' : 'modules'} />
          {/* A path's topic count is in the line below; the catalog's hands-on count is for the full track. */}
          {!hasPath && <TrackStat value={language.total_topics} label="topics" />}
          {!hasPath && <TrackStat value={handsOnCount} label="hands-on" />}
          {hasStarted && <TrackStat value={language.completed_topics} label="complete" />}
        </dl>
        {hasPath && (
          <p className="-mt-2 text-sm font-medium text-track-ink">
            Your path: {language.path.topic_count} of {language.path.full_topic_count} topics
          </p>
        )}
        <TrackScoreLine language={language} />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          {nextTopic ? (
            <>
              <p className="min-w-0 flex-1 text-sm">
                <span className="block text-xs text-muted-foreground">
                  {hasStarted ? 'Next topic' : 'First topic'}
                </span>
                <span className="line-clamp-1 font-medium">{nextTopic.title}</span>
              </p>
              <Button asChild className="bg-track text-track-foreground shadow-sm hover:bg-track/90">
                <Link to={routes.topic(language.id, nextTopic.topic_id)}>
                  {hasStarted ? 'Continue' : 'Start'} <ArrowRight aria-hidden />
                  <span className="sr-only"> {language.name}</span>
                </Link>
              </Button>
            </>
          ) : (
            <Button asChild variant="outline">
              <Link to={routes.interviewCenter(language.id)}>Every topic complete: practice interviews</Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

function TrackStat({ value, label }) {
  if (value === undefined || value === null) return null;
  return (
    <div className="flex items-baseline gap-1">
      <dt className="sr-only">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
      <span aria-hidden className="text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

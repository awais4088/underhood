import { Link } from 'react-router-dom';
import { ArrowRight, History } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { Button } from '@/components/ui/button';
import { topicNextStep } from '@/features/topics/utils';
import { trackThemeStyle } from '@/lib/trackTheme';
import { NEXT_STEP_LABELS, TRACK_PAGE_LABELS } from '../constants';
import { useLanguage } from '../hooks';
import { findTopic, parseTrackPath } from '../utils';
import { ResumeTopicSteps } from './ResumeTopicSteps';

// "Continue where you left off", the featured card on Home: the last track page visited (`path`) in its
// track's color, the topic's title and, for a topic, its steps and what is next (from the track's
// curriculum, no extra request beyond the track). Renders nothing for a path that isn't a known track page.
export function ResumeCard({ path, languages }) {
  const { theme } = useTheme();
  const target = parseTrackPath(path);
  const language = languages.find((track) => track.id === target?.languageId);
  const isTopic = target?.page === 'topic';
  const { data: languageDetail } = useLanguage(isTopic && language ? language.id : undefined);
  if (!target || !language) return null;

  const topic = isTopic ? findTopic(languageDetail?.modules ?? [], target.id) : null;
  const nextStep = topic ? topicNextStep(topic) : null;

  return (
    <section
      aria-labelledby="resume-heading"
      style={trackThemeStyle(language.color, theme)}
      className="relative isolate overflow-hidden rounded-3xl border bg-card p-6 shadow-sm sm:p-8 motion-safe:animate-rise"
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-br from-track/15 via-transparent to-transparent"
      />
      <div
        aria-hidden
        className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-track opacity-20 blur-3xl"
      />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-3">
          <h2
            id="resume-heading"
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"
          >
            <History className="size-4" aria-hidden /> Continue where you left off
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-track/30 bg-track/10 px-2.5 py-0.5 text-xs font-medium text-track-ink">
            <span aria-hidden className="size-1.5 rounded-full bg-track" />
            {language.name}
          </span>
          <p className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {topic?.title ?? TRACK_PAGE_LABELS[target.page]}
          </p>
          {topic && <p className="text-sm text-muted-foreground">{topic.module_title}</p>}
          {nextStep && <ResumeTopicSteps steps={nextStep.steps} />}
        </div>
        <div className="flex shrink-0 flex-col gap-2 lg:items-end">
          {nextStep && (
            <p className="text-sm text-muted-foreground">
              Up next:{' '}
              <span className="font-medium text-foreground">{NEXT_STEP_LABELS[nextStep.action]}</span>
            </p>
          )}
          <Button
            asChild
            size="lg"
            className="h-12 bg-track px-7 text-base text-track-foreground shadow-md hover:bg-track/90"
          >
            <Link to={path}>
              Continue <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

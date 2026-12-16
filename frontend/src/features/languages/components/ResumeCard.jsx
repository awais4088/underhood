import { Link } from 'react-router-dom';
import { ArrowRight, History } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { Button } from '@/components/ui/button';
import { trackThemeStyle } from '@/lib/trackTheme';
import { TRACK_PAGE_LABELS } from '../constants';
import { useLanguage } from '../hooks';
import { findTopic, parseTrackPath } from '../utils';

// "Continue where you left off": the last track page visited (`path`), with its track's color and the
// topic's title when it was a topic. Renders nothing when the path isn't a known track page.
export function ResumeCard({ path, languages }) {
  const { theme } = useTheme();
  const target = parseTrackPath(path);
  const language = languages.find((track) => track.id === target?.languageId);
  const { data: languageDetail } = useLanguage(
    target?.page === 'topic' && language ? language.id : undefined,
  );
  if (!target || !language) return null;

  const topicTitle =
    target.page === 'topic' ? findTopic(languageDetail?.modules ?? [], target.id)?.title : null;
  const pageLabel = TRACK_PAGE_LABELS[target.page];

  return (
    <section
      aria-labelledby="resume-heading"
      style={trackThemeStyle(language.color, theme)}
      className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs sm:p-6"
    >
      <div aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-track" />
      <div
        aria-hidden
        className="absolute -top-20 -right-20 size-56 rounded-full bg-track opacity-10 blur-3xl"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2
            id="resume-heading"
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"
          >
            <History className="size-4" aria-hidden /> Continue where you left off
          </h2>
          <p className="truncate text-xl font-semibold tracking-tight">{topicTitle ?? pageLabel}</p>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-track-ink">{language.name}</span>
            {topicTitle && ` · ${pageLabel}`}
          </p>
        </div>
        <Button asChild size="lg" className="bg-track text-track-foreground hover:bg-track/90">
          <Link to={path}>
            Continue <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}

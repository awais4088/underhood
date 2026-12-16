import { Link } from 'react-router-dom';
import { Route } from 'lucide-react';
import { routes } from '@/lib/routes';
import { PATH_CHANGES_NOTE } from '../constants';
import { PathStageList } from './PathStageList';

// The top of a track overview for a learner with a personal path: "Your learning path · 34 of 186
// topics", why these topics (the AI's rationale, addressed to the learner) and the stages with progress.
// `language` is the track view, whose modules are the path's stages.
export function PathHeaderCard({ language }) {
  const { path } = language;
  const topicCount = path.topic_count ?? language.total_topics;

  return (
    <section
      aria-labelledby="path-heading"
      className="relative isolate overflow-hidden rounded-2xl border bg-card shadow-xs"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-track/12 to-transparent"
      />
      <div
        aria-hidden
        className="absolute -top-20 -right-16 -z-10 size-56 rounded-full bg-track/20 blur-3xl"
      />
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-track text-track-foreground shadow-sm">
            <Route className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="path-heading" className="text-lg font-semibold tracking-tight">
              Your learning path
              <span className="font-normal text-muted-foreground"> · </span>
              <span className="tabular-nums">
                {topicCount} of {path.full_topic_count} topics
              </span>
            </h2>
            <p className="text-sm text-muted-foreground">
              {language.modules.length} stages, in an order where each topic builds on the last.
            </p>
          </div>
        </div>
        {path.rationale && <p className="max-w-[72ch] text-pretty leading-relaxed">{path.rationale}</p>}
        <PathStageList languageId={language.id} stages={language.modules} />
        <p className="text-xs text-muted-foreground">
          {PATH_CHANGES_NOTE}{' '}
          <Link
            to={`${routes.settings()}#learning-profile`}
            className="font-medium text-foreground underline underline-offset-4"
          >
            Learning profile
          </Link>
        </p>
      </div>
    </section>
  );
}

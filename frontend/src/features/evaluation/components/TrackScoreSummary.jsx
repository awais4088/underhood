import { Link } from 'react-router-dom';
import { ArrowRight, Gauge } from 'lucide-react';
import { ScoreMeter } from '@/components/common/ScoreMeter';
import { formatPercent } from '@/lib/format';
import { categoryLabels, describeCategoryWeights, summarizeEvaluation } from '../utils';
import { EarlyEstimateBadge } from './EarlyEstimateBadge';

// The track score, summary first: the number, one plain-language sentence, then a bar per category.
// `detailsTo` adds a "How is this calculated?" link (to the Progress page). Before any score, one line
// says how the score will be built. `language` is the track (summary or detail payload).
export function TrackScoreSummary({ language, detailsTo }) {
  const { evaluation } = language;
  const labels = categoryLabels(language.kind);
  const hasScore = evaluation.overall !== null;

  return (
    <section
      aria-labelledby="track-score-heading"
      className="space-y-3 rounded-xl border bg-card p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="track-score-heading" className="text-sm font-medium text-muted-foreground">
          Track score
        </h2>
        {hasScore && (
          <>
            <span className="text-3xl font-semibold tabular-nums">{formatPercent(evaluation.overall)}</span>
            <EarlyEstimateBadge evaluation={evaluation} labels={labels} />
          </>
        )}
      </div>
      {hasScore ? (
        <>
          <p className="text-sm">{summarizeEvaluation(evaluation, labels)}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {evaluation.categories.map((category) =>
              category.score === null ? (
                <p key={category.category} className="text-sm text-muted-foreground">
                  {labels[category.category] ?? category.category}: none yet
                </p>
              ) : (
                <ScoreMeter
                  key={category.category}
                  label={labels[category.category] ?? category.category}
                  score={category.score}
                />
              ),
            )}
          </div>
        </>
      ) : (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Gauge className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your track score appears after your first quiz. It combines{' '}
          {describeCategoryWeights(evaluation.categories, labels)}.
        </p>
      )}
      {detailsTo && hasScore && (
        <Link
          to={detailsTo}
          className="inline-flex items-center gap-1 text-sm text-track-ink underline-offset-2 hover:underline"
        >
          How is this calculated? <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </section>
  );
}

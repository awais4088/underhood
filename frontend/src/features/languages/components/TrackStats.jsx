import { ScoreMeter } from '@/components/common/ScoreMeter';
import { OverallScore } from '@/features/evaluation/components/OverallScore';
import { ReadinessSummary } from '@/features/evaluation/components/ReadinessSummary';
import { LEARNING_STATUS_LABELS } from '../constants';

function StatTile({ title, children }) {
  return (
    <section className="space-y-2 rounded-xl border bg-card px-4 py-3 shadow-xs">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

// Progress, overall evaluation and interview readiness of a track, side by side.
export function TrackStats({ language }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatTile title="Progress">
        <ScoreMeter
          label={LEARNING_STATUS_LABELS[language.learning_status]}
          score={language.progress_percent}
          hint={`${language.completed_topics} of ${language.total_topics} topics passed · ${language.learned_topics} marked learned`}
        />
      </StatTile>
      <StatTile title="Overall evaluation">
        <OverallScore evaluation={language.evaluation} size="small" />
        <p className="text-xs text-muted-foreground">From completed assessments, interviews and coding.</p>
      </StatTile>
      <StatTile title="Interview readiness">
        <ReadinessSummary readiness={language.readiness} />
      </StatTile>
    </div>
  );
}

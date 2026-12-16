import { ScoreMeter } from '@/components/common/ScoreMeter';
import { COMPETENCY_LABELS } from '../constants';

export function CompetencyScores({ competencies }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Object.entries(competencies).map(([competency, score]) => (
        <ScoreMeter key={competency} label={COMPETENCY_LABELS[competency] ?? competency} score={score} />
      ))}
    </div>
  );
}

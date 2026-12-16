import { ScoreBadge } from '@/components/common/ScoreBadge';
import { useLanguageSummary } from '@/features/languages/hooks';

// A concept's assessment, interview and coding scores. Assessment and interview scores are colored
// against the language's pass mark and interview-ready threshold, so a failing score is never green.
export function ConceptScoreBadges({ languageId, concept }) {
  const { data: language } = useLanguageSummary(languageId);
  return (
    <>
      <ScoreBadge label="Assessment" score={concept.assessment.score} goodScore={language?.pass_threshold} />
      <ScoreBadge
        label="Interview"
        score={concept.interview.score}
        goodScore={language?.interview_ready_threshold}
      />
      <ScoreBadge label="Coding" score={concept.coding.score} />
    </>
  );
}

import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { QueryState } from '@/components/common/QueryState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useLanguageSummary } from '@/features/languages/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';
import { useTopicAssessments } from '../hooks';
import { AssessmentAttemptList } from './AssessmentAttemptList';
import { NewQuizDialog } from './NewQuizDialog';
import { StartQuizButton } from './StartQuizButton';

// Quiz tab of an unlocked topic (a locked topic has no tabs): what the quiz is, start or continue one,
// and past attempts.
export function TopicAssessmentPanel({ languageId, concept }) {
  const { data: language } = useLanguageSummary(languageId);
  const assessmentsQuery = useTopicAssessments(languageId, concept.topic_id);
  const passThreshold = language?.pass_threshold;
  const attempts = assessmentsQuery.data ?? [];
  const inProgress = attempts.find((attempt) => attempt.status === ATTEMPT_STATUS.IN_PROGRESS);

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="min-w-0 flex-1 basis-72 space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            Topic quiz {concept.assessment_passed && <StatusBadge tone="success">Passed</StatusBadge>}
          </p>
          <p className="text-sm text-muted-foreground">
            Questions on concepts, predicting output, debugging and more. Score{' '}
            <span className="font-medium text-foreground">{formatPercent(passThreshold)}</span> to complete
            this topic, unlock the next one and open interviews. Short answers are graded by AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {inProgress ? (
            <>
              <Button asChild variant="outline">
                <Link to={routes.assessment(languageId, inProgress.id)}>
                  <PlayCircle aria-hidden /> Continue quiz
                </Link>
              </Button>
              <NewQuizDialog languageId={languageId} topicId={concept.topic_id} />
            </>
          ) : (
            <StartQuizButton
              languageId={languageId}
              topicId={concept.topic_id}
              variant="outline"
              label={concept.assessment.attempts > 0 ? 'Retake quiz' : 'Take the quiz'}
            />
          )}
        </div>
      </div>

      <QueryState query={assessmentsQuery} loadingLabel="Loading attempts…" />
      {attempts.length > 0 && (
        <section aria-labelledby="quiz-attempts-heading" className="space-y-2">
          <h3 id="quiz-attempts-heading" className="text-sm font-medium text-muted-foreground">
            Your attempts
          </h3>
          <AssessmentAttemptList languageId={languageId} attempts={attempts} passThreshold={passThreshold} />
        </section>
      )}
    </div>
  );
}

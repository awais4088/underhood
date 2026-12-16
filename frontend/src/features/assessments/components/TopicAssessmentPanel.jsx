import { Link } from 'react-router-dom';
import { Lock, PlayCircle } from 'lucide-react';
import { QueryState } from '@/components/common/QueryState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useLanguageSummary } from '@/features/languages/hooks';
import { QuizLockedNote } from '@/features/topics/components/QuizLockedNote';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';
import { useTopicAssessments } from '../hooks';
import { AssessmentAttemptList } from './AssessmentAttemptList';
import { NewQuizDialog } from './NewQuizDialog';
import { StartQuizButton } from './StartQuizButton';

// Quiz tab of a topic: what the quiz is, start or continue one, and past attempts. While the topic's
// quiz is locked it says what unlocks it.
export function TopicAssessmentPanel({ languageId, concept }) {
  const { data: language } = useLanguageSummary(languageId);
  const assessmentsQuery = useTopicAssessments(languageId, concept.unlocked ? concept.topic_id : undefined);
  const passThreshold = language?.pass_threshold;
  const attempts = assessmentsQuery.data ?? [];
  const inProgress = attempts.find((attempt) => attempt.status === ATTEMPT_STATUS.IN_PROGRESS);

  if (!concept.unlocked) {
    return (
      <div className="space-y-2 rounded-lg border border-dashed p-6">
        <p className="flex items-center gap-2 font-medium">
          <Lock className="size-4 text-muted-foreground" aria-hidden /> Quiz locked
        </p>
        <QuizLockedNote languageId={languageId} concept={concept} showIcon={false} />
        <p className="text-sm text-muted-foreground">Meanwhile, the lesson and the mentor are open.</p>
      </div>
    );
  }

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

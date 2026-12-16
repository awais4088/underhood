import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { useStartAssessmentStatus } from '../hooks';

// "Writing your quiz…" while a quiz for the topic is being written (by any StartQuizButton), or the
// error if that failed.
export function QuizStartStatus({ languageId, topicId }) {
  const { isPending, error } = useStartAssessmentStatus(languageId, topicId);
  if (isPending) return <AiWorkingNotice label="Writing your quiz…" />;
  return <ErrorBanner error={error} title="Couldn't start the quiz" />;
}

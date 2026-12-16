import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { useStartInterviewStatus } from '../hooks';

// "Preparing your interviewer…" while an interview in this track is being set up (by any
// StartInterviewButton), or the error if that failed.
export function InterviewStartStatus({ languageId }) {
  const { isPending, error } = useStartInterviewStatus(languageId);
  if (isPending) return <AiWorkingNotice label="Preparing your interviewer…" hint="Usually 10–30 s." />;
  return <ErrorBanner error={error} title="Couldn't start the interview" />;
}

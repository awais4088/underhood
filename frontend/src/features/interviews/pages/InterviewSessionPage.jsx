import { Navigate, useParams } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { QueryState } from '@/components/common/QueryState';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguageSummary } from '@/features/languages/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { parseRecordId, routes } from '@/lib/routes';
import { InterviewConversation } from '../components/InterviewConversation';
import { InterviewEvaluation } from '../components/InterviewEvaluation';
import { InterviewTranscript } from '../components/InterviewTranscript';
import { useInterview } from '../hooks';

// One interview: the conversation while in progress, the interview report and transcript once finished,
// or a notice if it was ended without scoring. Breadcrumb: track › Interviews.
export function InterviewSessionPage() {
  const { languageId, interviewId: interviewIdParam } = useParams();
  const interviewId = parseRecordId(interviewIdParam);
  const interviewQuery = useInterview(interviewId);
  const interview = interviewQuery.data;
  const { data: language } = useLanguageSummary(languageId);
  const notFound = {
    title: 'Interview not found',
    message: "This interview doesn't exist.",
    backTo: routes.interviewCenter(languageId),
    backLabel: 'Back to interviews',
  };

  if (interviewId === null) return <NotFoundPage {...notFound} />;
  if (interview && interview.language_id !== languageId) {
    return <Navigate replace to={routes.interview(interview.language_id, interview.id)} />;
  }

  return (
    <>
      <QueryState query={interviewQuery} loadingLabel="Loading interview…" notFound={notFound} />
      {interview && (
        <>
          <PageHeader
            title={`Interview: ${interview.topics.map((topic) => topic.title).join(', ')}`}
            description={formatDate(interview.created_at)}
            breadcrumbs={[
              { label: language?.name ?? languageId, to: routes.track(languageId) },
              { label: 'Interviews', to: routes.interviewCenter(languageId) },
            ]}
          />
          {interview.status === ATTEMPT_STATUS.IN_PROGRESS && (
            <InterviewConversation interview={interview} onResync={() => interviewQuery.refetch()} />
          )}
          {interview.status === ATTEMPT_STATUS.COMPLETED && interview.evaluation && (
            <div className="space-y-6">
              <InterviewEvaluation interview={interview} />
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Transcript</CardTitle>
                </CardHeader>
                <CardContent>
                  <InterviewTranscript turns={interview.turns} />
                </CardContent>
              </Card>
            </div>
          )}
          {interview.status === ATTEMPT_STATUS.ABANDONED && (
            <div className="space-y-6">
              <EmptyState
                icon={Ban}
                title="This interview was stopped"
                description="It was ended without scoring, so it doesn't count toward your scores. The transcript is below."
              />
              <InterviewTranscript turns={interview.turns} />
            </div>
          )}
        </>
      )}
    </>
  );
}

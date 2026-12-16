import { Navigate, useParams } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { QueryState } from '@/components/common/QueryState';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { parseRecordId, routes } from '@/lib/routes';
import { InterviewConversation } from '../components/InterviewConversation';
import { InterviewEvaluation } from '../components/InterviewEvaluation';
import { InterviewTranscript } from '../components/InterviewTranscript';
import { useInterview } from '../hooks';

export function InterviewSessionPage() {
  const { languageId, interviewId: interviewIdParam } = useParams();
  const interviewId = parseRecordId(interviewIdParam);
  const interviewQuery = useInterview(interviewId);
  const interview = interviewQuery.data;

  if (interviewId === null) return <NotFoundPage message="There is no such interview." />;
  if (interview && interview.language_id !== languageId) {
    return <Navigate replace to={routes.interview(interview.language_id, interview.id)} />;
  }

  return (
    <>
      <QueryState query={interviewQuery} loadingLabel="Loading interview…" />
      {interview && (
        <>
          <PageHeader
            title={`Interview: ${interview.topics.map((topic) => topic.title).join(', ')}`}
            breadcrumbs={[
              { label: 'Overview', to: routes.track(languageId) },
              { label: 'Interview Center', to: routes.interviewCenter(languageId) },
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
                title="This interview was abandoned"
                description="It doesn't count toward your scores."
              />
              <InterviewTranscript turns={interview.turns} />
            </div>
          )}
        </>
      )}
    </>
  );
}

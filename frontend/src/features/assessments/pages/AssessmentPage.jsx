import { Navigate, useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { PageHeader } from '@/components/layout/PageHeader';
import { useTopic } from '@/features/topics/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { parseRecordId, routes } from '@/lib/routes';
import { AbandonedAssessmentNotice } from '../components/AbandonedAssessmentNotice';
import { AssessmentForm } from '../components/AssessmentForm';
import { AssessmentResults } from '../components/AssessmentResults';
import { useAssessment } from '../hooks';

export function AssessmentPage() {
  const { languageId, assessmentId: assessmentIdParam } = useParams();
  const assessmentId = parseRecordId(assessmentIdParam);
  const assessmentQuery = useAssessment(assessmentId);
  const assessment = assessmentQuery.data;
  const isInThisTrack = assessment?.language_id === languageId;
  const topicQuery = useTopic(languageId, isInThisTrack ? assessment.topic_id : undefined);
  const topicTitle = topicQuery.data?.concept.title ?? assessment?.topic_id;

  if (assessmentId === null) return <NotFoundPage message="There is no such assessment." />;
  if (assessment && !isInThisTrack) {
    return <Navigate replace to={routes.assessment(assessment.language_id, assessment.id)} />;
  }

  return (
    <>
      <QueryState query={assessmentQuery} loadingLabel="Loading assessment…" />
      {assessment && (
        <>
          <PageHeader
            title={`Assessment: ${topicTitle}`}
            description={`${assessment.questions.length} questions. Pass mark ${assessment.pass_threshold}%.`}
            breadcrumbs={[
              { label: 'Overview', to: routes.track(languageId) },
              { label: topicTitle, to: routes.topic(languageId, assessment.topic_id) },
            ]}
          />
          {assessment.status === ATTEMPT_STATUS.COMPLETED && (
            <AssessmentResults languageId={languageId} assessment={assessment} />
          )}
          {assessment.status === ATTEMPT_STATUS.IN_PROGRESS && <AssessmentForm assessment={assessment} />}
          {assessment.status === ATTEMPT_STATUS.ABANDONED && (
            <AbandonedAssessmentNotice languageId={languageId} topicId={assessment.topic_id} />
          )}
        </>
      )}
    </>
  );
}

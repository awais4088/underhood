import { Navigate, useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { PageHeader } from '@/components/layout/PageHeader';
import { useCurriculumTree, useLanguage, useLanguageSummary } from '@/features/languages/hooks';
import { findTopic } from '@/features/languages/utils';
import { useTopic } from '@/features/topics/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatPercent } from '@/lib/format';
import { parseRecordId, routes } from '@/lib/routes';
import { AbandonedAssessmentNotice } from '../components/AbandonedAssessmentNotice';
import { AssessmentForm } from '../components/AssessmentForm';
import { AssessmentResults } from '../components/AssessmentResults';
import { useAssessment } from '../hooks';

// A quiz attempt: the questions while in progress, the graded result once submitted, or a notice if it
// was stopped. Breadcrumb: track › module › topic.
export function AssessmentPage() {
  const { languageId, assessmentId: assessmentIdParam } = useParams();
  const assessmentId = parseRecordId(assessmentIdParam);
  const assessmentQuery = useAssessment(assessmentId);
  const assessment = assessmentQuery.data;
  const isInThisTrack = assessment?.language_id === languageId;
  const topicQuery = useTopic(languageId, isInThisTrack ? assessment.topic_id : undefined);
  const { data: language } = useLanguageSummary(languageId);
  const { data: languageDetail } = useLanguage(languageId);
  const { revealModule } = useCurriculumTree();
  const topic = topicQuery.data;
  const topicTitle = topic?.concept.title ?? assessment?.topic_id;
  const notFound = {
    title: 'Quiz not found',
    message: "This quiz doesn't exist.",
    backTo: routes.track(languageId),
    backLabel: `Back to ${language?.name ?? 'the track'}`,
  };

  if (assessmentId === null) return <NotFoundPage {...notFound} />;
  if (assessment && !isInThisTrack) {
    return <Navigate replace to={routes.assessment(assessment.language_id, assessment.id)} />;
  }
  const nextTopicId = topic?.next_topic?.topic_id;
  const isNextTopicUnlocked = Boolean(
    languageDetail && findTopic(languageDetail.modules, nextTopicId)?.unlocked,
  );

  return (
    <>
      <QueryState query={assessmentQuery} loadingLabel="Loading quiz…" notFound={notFound} />
      {assessment && (
        <>
          <PageHeader
            title={`Quiz: ${topicTitle}`}
            description={`${assessment.questions.length} questions · pass mark ${formatPercent(assessment.pass_threshold)}`}
            breadcrumbs={[
              { label: language?.name ?? languageId, to: routes.track(languageId) },
              ...(topic
                ? [
                    {
                      label: topic.concept.module_title,
                      onClick: () => revealModule(topic.concept.module_id),
                    },
                  ]
                : []),
              { label: topicTitle, to: routes.topic(languageId, assessment.topic_id) },
            ]}
          />
          {assessment.status === ATTEMPT_STATUS.COMPLETED && (
            <AssessmentResults
              languageId={languageId}
              assessment={assessment}
              topic={topic}
              isNextTopicUnlocked={isNextTopicUnlocked}
            />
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

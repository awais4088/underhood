import { useNavigate } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useLanguageSummary } from '@/features/languages/hooks';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';
import { useStartAssessment, useTopicAssessments } from '../hooks';
import { AssessmentAttemptList } from './AssessmentAttemptList';

// Assessment tab of a topic: start a new assessment or reopen past attempts.
export function TopicAssessmentPanel({ languageId, concept }) {
  const navigate = useNavigate();
  const { data: language } = useLanguageSummary(languageId);
  const assessmentsQuery = useTopicAssessments(languageId, concept.topic_id);
  const startAssessment = useStartAssessment(languageId, concept.topic_id);
  const passThreshold = language?.pass_threshold;

  function handleStart() {
    startAssessment.mutate(undefined, {
      onSuccess: (assessment) => navigate(routes.assessment(languageId, assessment.id)),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <p className="font-medium">Topic assessment</p>
          <p className="text-sm text-muted-foreground">
            Concept, output prediction, debugging, internals and scenario questions. Score{' '}
            {formatPercent(passThreshold)} or more to complete the topic and unlock interviews on it.
          </p>
          {concept.assessment_passed && <StatusBadge tone="success">Passed</StatusBadge>}
        </div>
        <Button onClick={handleStart} disabled={startAssessment.isPending}>
          <ClipboardCheck /> {concept.assessment.attempts > 0 ? 'Take it again' : 'Start assessment'}
        </Button>
      </div>
      {startAssessment.isPending && <AiWorkingNotice label="Writing your assessment…" />}
      <ErrorBanner error={startAssessment.error} />

      <QueryState query={assessmentsQuery} loadingLabel="Loading attempts…" />
      {assessmentsQuery.data && (
        <AssessmentAttemptList
          languageId={languageId}
          attempts={assessmentsQuery.data}
          passThreshold={passThreshold}
        />
      )}
    </div>
  );
}

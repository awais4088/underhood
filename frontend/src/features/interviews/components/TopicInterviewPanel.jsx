import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { QueryState } from '@/components/common/QueryState';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { useLanguageSummary } from '@/features/languages/hooks';
import { useInterviews } from '../hooks';
import { InterviewHistoryTable } from './InterviewHistoryTable';
import { StartInterviewButton } from './StartInterviewButton';

// Interview tab of a topic: start an interview once the assessment is passed, and see past ones.
export function TopicInterviewPanel({ languageId, concept }) {
  const { data: language } = useLanguageSummary(languageId);
  const interviewsQuery = useInterviews(languageId, { topicId: concept.topic_id });

  if (!concept.assessment_passed) {
    return (
      <EmptyState
        icon={Lock}
        title="Interviews open after the assessment"
        description="Pass this topic's assessment first. Then you can take as many interviews on it as you like."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <p className="font-medium">Technical interview on {concept.title}</p>
          <p className="text-sm text-muted-foreground">
            An AI interviewer asks one question at a time, follows up on your answers, then gives a detailed
            evaluation. Each completed interview counts toward your score.
          </p>
          <ScoreBadge
            label="Interview score"
            score={concept.interview.score}
            goodScore={language?.interview_ready_threshold}
          />
        </div>
        <StartInterviewButton languageId={languageId} topicIds={[concept.topic_id]} />
      </div>
      <QueryState query={interviewsQuery} loadingLabel="Loading interviews…" />
      {interviewsQuery.data && (
        <InterviewHistoryTable languageId={languageId} interviews={interviewsQuery.data} />
      )}
    </div>
  );
}

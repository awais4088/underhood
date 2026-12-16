import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { QueryState } from '@/components/common/QueryState';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { Button } from '@/components/ui/button';
import { useLanguageSummary } from '@/features/languages/hooks';
import { TOPIC_TABS } from '@/features/topics/constants';
import { formatPercent } from '@/lib/format';
import { useInterviews } from '../hooks';
import { InterviewHistoryTable } from './InterviewHistoryTable';
import { StartInterviewButton } from './StartInterviewButton';

// Interview tab of a topic: start an interview once the topic is complete (quiz passed), and see the
// interviews on this topic.
export function TopicInterviewPanel({ languageId, concept, onOpenTab }) {
  const { data: language } = useLanguageSummary(languageId);
  const interviewsQuery = useInterviews(languageId, { topicId: concept.topic_id });
  const readyMark = language?.interview_ready_threshold;

  if (!concept.assessment_passed) {
    return (
      <EmptyState
        icon={Lock}
        title="Interviews unlock when you pass this topic's quiz"
        description="Then you can take as many mock interviews on it as you like."
        action={
          concept.unlocked && (
            <Button variant="outline" onClick={() => onOpenTab(TOPIC_TABS.QUIZ)}>
              Go to the quiz
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="min-w-0 flex-1 basis-72 space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            Mock interview on {concept.title}
            <ScoreBadge label="Interview score" score={concept.interview.score} goodScore={readyMark} />
          </p>
          <p className="text-sm text-muted-foreground">
            An AI interviewer asks one question at a time, follows up on your answers, then writes an
            interview report. {formatPercent(readyMark)} or more makes this topic interview-ready.
          </p>
        </div>
        <StartInterviewButton
          languageId={languageId}
          topicIds={[concept.topic_id]}
          variant="outline"
          label={concept.interview.attempts > 0 ? 'Interview again' : 'Start interview'}
        />
      </div>
      <QueryState query={interviewsQuery} loadingLabel="Loading interviews…" />
      {interviewsQuery.data?.length > 0 && (
        <InterviewHistoryTable languageId={languageId} interviews={interviewsQuery.data} />
      )}
    </div>
  );
}

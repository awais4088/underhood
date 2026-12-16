import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, RotateCcw } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { InterviewStartStatus } from '@/features/interviews/components/InterviewStartStatus';
import { StartInterviewButton } from '@/features/interviews/components/StartInterviewButton';
import { TOPIC_TABS } from '@/features/topics/constants';
import { formatPercent, formatScoreAgainst } from '@/lib/format';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { QuizStartStatus } from './QuizStartStatus';
import { StartQuizButton } from './StartQuizButton';

// The result of a quiz and what to do next. Passed: the topic is complete and the next one unlocked
// ([Next topic], [Start an interview], [Back to topic]). Not passed: by how much, and [Review the
// lesson] before [Retake quiz]. `topic` is the topic detail (title and next topic), if loaded.
export function QuizOutcome({ ref, languageId, assessment, missedCount, topic, isNextTopicUnlocked }) {
  const { passed, pass_threshold: passMark, topic_id: topicId } = assessment;
  const nextTopic = topic?.next_topic;
  const total = assessment.questions.length;

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="quiz-outcome-heading"
      className={cn(
        'space-y-4 rounded-xl border p-5 outline-none',
        passed ? 'border-success/40 bg-success/5' : 'bg-card',
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-4xl font-semibold tabular-nums">
          {formatScoreAgainst(assessment.score, passMark)}
        </span>
        <StatusBadge tone={passed ? 'success' : 'attention'} icon={passed ? Award : RotateCcw}>
          {passed ? 'Passed' : 'Not passed'}
        </StatusBadge>
      </div>
      <div className="space-y-1" role="status">
        <h2 id="quiz-outcome-heading" className="text-lg font-semibold">
          {passed ? 'Passed: topic complete' : `Not passed yet: you need ${formatPercent(passMark)}`}
        </h2>
        <p className="text-sm text-muted-foreground">
          {passed
            ? nextTopic && isNextTopicUnlocked
              ? `“${nextTopic.title}” is now unlocked, and you can take mock interviews on this topic.`
              : 'You can now take mock interviews on this topic.'
            : `${total - missedCount} of ${total} answers were fully right. Review the questions you missed and the lesson, then retake the quiz.`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {passed ? (
          <>
            {nextTopic && (
              <Button asChild>
                <Link to={routes.topic(languageId, nextTopic.topic_id)}>
                  Next topic <ArrowRight aria-hidden />
                </Link>
              </Button>
            )}
            <StartInterviewButton
              languageId={languageId}
              topicIds={[topicId]}
              label="Start an interview"
              variant={nextTopic ? 'outline' : 'default'}
            />
            <Button asChild variant="ghost">
              <Link to={routes.topic(languageId, topicId)}>Back to topic</Link>
            </Button>
          </>
        ) : (
          <>
            <Button asChild>
              <Link to={routes.topic(languageId, topicId, { tab: TOPIC_TABS.LESSON })}>
                <BookOpen aria-hidden /> Review the lesson
              </Link>
            </Button>
            <StartQuizButton
              languageId={languageId}
              topicId={topicId}
              label="Retake quiz"
              variant="outline"
            />
          </>
        )}
      </div>
      <QuizStartStatus languageId={languageId} topicId={topicId} />
      <InterviewStartStatus languageId={languageId} />
    </section>
  );
}

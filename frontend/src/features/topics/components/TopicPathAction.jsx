import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ClipboardList, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StartQuizButton } from '@/features/assessments/components/StartQuizButton';
import { StartInterviewButton } from '@/features/interviews/components/StartInterviewButton';
import { routes } from '@/lib/routes';
import { TOPIC_TABS } from '../constants';

// The one primary button of a topic page (from topicNextStep), plus a secondary link where it helps.
// `step` is topicNextStep's result for an unlocked topic; `nextTopic` the next topic. (A locked topic's
// "Go to …" button lives in TopicLockedState.)
export function TopicPathAction({ languageId, concept, step, nextTopic, onOpenTab }) {
  const topicId = concept.topic_id;
  const quizStart = (
    <StartQuizButton
      languageId={languageId}
      topicId={topicId}
      onBeforeStart={() => onOpenTab(TOPIC_TABS.QUIZ)}
    />
  );

  switch (step.action) {
    case 'read':
      return (
        <Button onClick={() => onOpenTab(TOPIC_TABS.LESSON, { scroll: true })}>
          <BookOpen aria-hidden /> Start reading
        </Button>
      );
    case 'start_quiz':
      return quizStart;
    case 'continue_quiz':
      return (
        <Button asChild>
          <Link to={routes.assessment(languageId, step.inProgressAttempt.id)}>
            <PlayCircle aria-hidden /> Continue quiz
          </Link>
        </Button>
      );
    case 'retake_quiz':
      return (
        <>
          <StartQuizButton
            languageId={languageId}
            topicId={topicId}
            label="Retake quiz"
            onBeforeStart={() => onOpenTab(TOPIC_TABS.QUIZ)}
          />
          {step.lastAttempt && (
            <Button asChild variant="outline">
              <Link to={routes.assessment(languageId, step.lastAttempt.id)}>
                <ClipboardList aria-hidden /> Review answers
              </Link>
            </Button>
          )}
        </>
      );
    case 'start_interview':
    case 'interview_again':
      return (
        <StartInterviewButton
          languageId={languageId}
          topicIds={[topicId]}
          label={step.action === 'start_interview' ? 'Start interview' : 'Interview again'}
        />
      );
    case 'next_topic':
      return (
        <Button asChild>
          <Link to={routes.topic(languageId, nextTopic.topic_id)}>
            Next topic <ArrowRight aria-hidden />
          </Link>
        </Button>
      );
    default:
      return null;
  }
}

import { InterviewStartStatus } from '@/features/interviews/components/InterviewStartStatus';
import { QuizStartStatus } from '@/features/assessments/components/QuizStartStatus';
import { useTopicAssessments } from '@/features/assessments/hooks';
import { useLanguage } from '@/features/languages/hooks';
import { findTopic } from '@/features/languages/utils';
import { formatPercent, formatScoreAgainst } from '@/lib/format';
import { topicNextStep } from '../utils';
import { ReadToggle } from './ReadToggle';
import { TopicPathAction } from './TopicPathAction';
import { TopicPathSteps } from './TopicPathSteps';

// Short detail under each step.
function stepDetails(concept, step, passMark) {
  const { assessment, interview, coding } = concept;
  return {
    read: concept.learned ? 'Marked as read' : 'Lesson',
    quiz:
      {
        done: `Passed · ${formatPercent(assessment.latest)}`,
        locked: 'Locked',
      }[step.steps.quiz] ??
      (step.inProgressAttempt
        ? 'In progress'
        : assessment.latest !== null
          ? `Last try ${formatScoreAgainst(assessment.latest, passMark)}`
          : `Pass mark ${formatPercent(passMark)}`),
    practice:
      step.steps.practice === 'locked'
        ? 'Locked'
        : coding.score !== null
          ? `Optional · ${formatPercent(coding.score)}`
          : 'Optional',
    interview:
      step.steps.interview === 'locked'
        ? 'After the quiz'
        : interview.latest !== null
          ? `Latest ${formatPercent(interview.latest)}`
          : 'Not yet',
  };
}

// What to tell the learner in each state (topicNextStep).
function stepMessage(state, { concept, passMark, readyMark, nextTopic, isNextUnlocked }) {
  switch (state) {
    case 'not_started':
      return 'Read the lesson, then take the quiz.';
    case 'ready_for_quiz':
      return `Take the quiz: score ${formatPercent(passMark)} or more to complete this topic and unlock the next one.`;
    case 'quiz_in_progress':
      return 'You have an unfinished quiz. Your answers are saved.';
    case 'quiz_failed':
      return `Last score ${formatScoreAgainst(concept.assessment.latest, passMark)}. You need ${formatPercent(passMark)}. Review the questions you missed, then retake it.`;
    case 'complete':
      return nextTopic && isNextUnlocked
        ? `Topic complete: “${nextTopic.title}” is unlocked. Next, try a mock interview on this topic.`
        : 'Topic complete. Next, try a mock interview on this topic.';
    case 'interviewed':
      return `Last interview ${formatPercent(concept.interview.latest)}. ${formatPercent(readyMark)} makes this topic interview-ready.`;
    case 'interview_ready':
      return 'Interview-ready. Keep practicing, or move on.';
    default:
      return null;
  }
}

// Under the topic title of an unlocked topic: the steps of the topic (three for a conceptual topic, which
// has no practice), where the learner is, and exactly one primary button for what to do next. A locked
// topic shows TopicLockedState instead.
export function TopicPath({ languageId, topic, activeTab, onOpenTab }) {
  const { concept } = topic;
  const { data: language } = useLanguage(languageId);
  const attemptsQuery = useTopicAssessments(languageId, concept.topic_id);
  const step = topicNextStep(concept, attemptsQuery.data, { nextTopic: topic.next_topic });
  const passMark = language?.pass_threshold;
  const message = stepMessage(step.state, {
    concept,
    passMark,
    readyMark: language?.interview_ready_threshold,
    nextTopic: topic.next_topic,
    isNextUnlocked: Boolean(language && findTopic(language.modules, topic.next_topic?.topic_id)?.unlocked),
  });

  return (
    <section
      aria-label="Your progress on this topic"
      className="space-y-3 rounded-xl border bg-card p-3 shadow-xs"
    >
      <TopicPathSteps
        steps={step.steps}
        details={stepDetails(concept, step, passMark)}
        activeTab={activeTab}
        onOpenTab={onOpenTab}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-1 pt-3">
        <div className="min-w-0 flex-1 basis-64">
          <p className="text-sm">{message}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ReadToggle languageId={languageId} concept={concept} />
          <TopicPathAction
            languageId={languageId}
            concept={concept}
            step={step}
            nextTopic={topic.next_topic}
            onOpenTab={onOpenTab}
          />
        </div>
      </div>
      <QuizStartStatus languageId={languageId} topicId={concept.topic_id} />
      <InterviewStartStatus languageId={languageId} />
    </section>
  );
}

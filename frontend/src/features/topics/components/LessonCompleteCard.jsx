import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TOPIC_TABS } from '../constants';
import { QuizLockedNote } from './QuizLockedNote';
import { ReadToggle } from './ReadToggle';

// End of the lesson: mark it as read, then go on to the quiz that completes the topic (or see what
// unlocks the quiz, if it is still locked).
export function LessonCompleteCard({ languageId, concept, onOpenTab }) {
  const canTakeQuiz = concept.unlocked && !concept.assessment_passed;

  return (
    <section
      aria-label="Finish the lesson"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-l-4 border-l-track bg-card p-4"
    >
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        <p className="font-semibold">
          {concept.learned ? 'Lesson marked as read' : 'You reached the end of the lesson'}
        </p>
        {concept.assessment_passed && (
          <p className="text-sm text-muted-foreground">
            You already completed this topic by passing its quiz.
          </p>
        )}
        {canTakeQuiz && (
          <p className="text-sm text-muted-foreground">
            Next step: pass the quiz to complete this topic and unlock the next one.
          </p>
        )}
        {!concept.unlocked && <QuizLockedNote languageId={languageId} concept={concept} />}
      </div>
      <div className="flex flex-wrap gap-2">
        <ReadToggle languageId={languageId} concept={concept} size="default" />
        {canTakeQuiz && (
          <Button onClick={() => onOpenTab(TOPIC_TABS.QUIZ, { scroll: true })}>
            Go to the quiz <ArrowRight aria-hidden />
          </Button>
        )}
      </div>
    </section>
  );
}

import { useState } from 'react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { useQuizAnswers, useSubmitAssessment } from '../hooks';
import { questionElementId } from '../utils';
import { AssessmentQuestionInput } from './AssessmentQuestionInput';
import { QuizSubmitBar } from './QuizSubmitBar';
import { UnansweredQuestionsDialog } from './UnansweredQuestionsDialog';

// A quiz in progress. Answers are saved locally as you go (useQuizAnswers). Submitting with unanswered
// questions asks first: they are sent as null and score 0.
export function AssessmentForm({ assessment }) {
  const { answers, setAnswer, unansweredIndexes } = useQuizAnswers(assessment);
  const submitAssessment = useSubmitAssessment(assessment.id);
  const [isConfirmOpen, setConfirmOpen] = useState(false);

  function submit() {
    setConfirmOpen(false);
    submitAssessment.mutate(answers);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (unansweredIndexes.length > 0) setConfirmOpen(true);
    else submit();
  }

  function goToFirstUnanswered() {
    const element = document.getElementById(questionElementId(unansweredIndexes[0]));
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element?.querySelector('button, textarea')?.focus({ preventScroll: true });
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-4">
      {assessment.questions.map((question, index) => (
        <AssessmentQuestionInput
          key={index}
          id={questionElementId(index)}
          question={question}
          index={index}
          answer={answers[index]}
          onAnswer={(value) => setAnswer(index, value)}
        />
      ))}
      {submitAssessment.isPending && (
        <AiWorkingNotice
          label="Grading your answers…"
          hint="Short answers are graded by AI. Usually 10–30 s."
        />
      )}
      <ErrorBanner error={submitAssessment.error} title="Couldn't submit the quiz" />
      <QuizSubmitBar
        answeredCount={answers.length - unansweredIndexes.length}
        questionCount={answers.length}
        isSubmitting={submitAssessment.isPending}
        onGoToUnanswered={unansweredIndexes.length > 0 ? goToFirstUnanswered : undefined}
      />
      <UnansweredQuestionsDialog
        open={isConfirmOpen}
        onOpenChange={setConfirmOpen}
        unansweredCount={unansweredIndexes.length}
        onConfirm={submit}
      />
    </form>
  );
}

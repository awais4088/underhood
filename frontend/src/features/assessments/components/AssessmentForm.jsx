import { useState } from 'react';
import { Send } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { Button } from '@/components/ui/button';
import { useSubmitAssessment } from '../hooks';
import { AssessmentQuestionInput } from './AssessmentQuestionInput';

// An assessment in progress. Unanswered questions are submitted as null and score 0.
export function AssessmentForm({ assessment }) {
  const [answers, setAnswers] = useState(() => assessment.questions.map(() => null));
  const submitAssessment = useSubmitAssessment(assessment.id);
  const answeredCount = answers.filter((answer) => answer !== null && answer !== '').length;

  function setAnswer(index, value) {
    setAnswers((current) => current.map((answer, answerIndex) => (answerIndex === index ? value : answer)));
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitAssessment.mutate(answers);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {assessment.questions.map((question, index) => (
        <AssessmentQuestionInput
          key={index}
          question={question}
          index={index}
          answer={answers[index]}
          onAnswer={(value) => setAnswer(index, value)}
        />
      ))}
      {submitAssessment.isPending && <AiWorkingNotice label="Grading your answers…" />}
      <ErrorBanner error={submitAssessment.error} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {answeredCount} of {assessment.questions.length} answered
        </span>
        <Button type="submit" disabled={submitAssessment.isPending}>
          <Send /> Submit assessment
        </Button>
      </div>
    </form>
  );
}

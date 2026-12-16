import { useNavigate } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { AiButton } from '@/features/system/components/AiButton';
import { routes } from '@/lib/routes';
import { useStartAssessment } from '../hooks';

// Writes a new quiz for a topic and opens it. Starting stops the topic's unfinished quiz, if any.
// Progress and errors are shown by QuizStartStatus, wherever the page puts it.
export function StartQuizButton({
  languageId,
  topicId,
  label = 'Take the quiz',
  variant,
  size,
  onBeforeStart,
}) {
  const navigate = useNavigate();
  const startAssessment = useStartAssessment(languageId, topicId);

  function handleStart() {
    onBeforeStart?.();
    startAssessment.mutate(undefined, {
      onSuccess: (assessment) => navigate(routes.assessment(languageId, assessment.id)),
    });
  }

  return (
    <AiButton variant={variant} size={size} onClick={handleStart} disabled={startAssessment.isPending}>
      <ClipboardCheck aria-hidden /> {label}
    </AiButton>
  );
}

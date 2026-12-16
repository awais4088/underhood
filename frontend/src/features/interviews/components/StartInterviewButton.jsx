import { useNavigate } from 'react-router-dom';
import { Loader2, MessagesSquare } from 'lucide-react';
import { AiButton } from '@/features/system/components/AiButton';
import { routes } from '@/lib/routes';
import { useStartInterview } from '../hooks';

// Starts an interview on one or more completed topics and opens it. Pages show the "Preparing your
// interviewer…" notice and errors with InterviewStartStatus.
export function StartInterviewButton({
  languageId,
  topicIds,
  label = 'Start interview',
  variant,
  size,
  disabled,
}) {
  const navigate = useNavigate();
  const startInterview = useStartInterview(languageId);

  function handleStart() {
    startInterview.mutate(topicIds, {
      onSuccess: (interview) => navigate(routes.interview(languageId, interview.id)),
    });
  }

  return (
    <AiButton
      variant={variant}
      size={size}
      onClick={handleStart}
      disabled={disabled || startInterview.isPending || topicIds.length === 0}
    >
      {startInterview.isPending ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <MessagesSquare aria-hidden />
      )}
      {label}
    </AiButton>
  );
}

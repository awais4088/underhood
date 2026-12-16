import { useNavigate } from 'react-router-dom';
import { Loader2, MessagesSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { useStartInterview } from '../hooks';

// Starts an interview on one or more completed concepts and opens it.
export function StartInterviewButton({ languageId, topicIds, label = 'Start interview', size, disabled }) {
  const navigate = useNavigate();
  const startInterview = useStartInterview(languageId);

  function handleStart() {
    startInterview.mutate(topicIds, {
      onSuccess: (interview) => navigate(routes.interview(languageId, interview.id)),
      onError: (error) => toast.error('Could not start the interview', { description: error.message }),
    });
  }

  return (
    <Button
      size={size}
      onClick={handleStart}
      disabled={disabled || startInterview.isPending || topicIds.length === 0}
    >
      {startInterview.isPending ? <Loader2 className="animate-spin" /> : <MessagesSquare />}
      {startInterview.isPending ? 'Preparing…' : label}
    </Button>
  );
}

import { RotateCcw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { AiButton } from '@/features/system/components/AiButton';
import { useStartAssessment } from '../hooks';
import { useNavigate } from 'react-router-dom';
import { routes } from '@/lib/routes';

// "Start a new quiz" while one is unfinished: starting stops the unfinished one, so it asks first.
export function NewQuizDialog({ languageId, topicId }) {
  const navigate = useNavigate();
  const startAssessment = useStartAssessment(languageId, topicId);

  function startNew() {
    startAssessment.mutate(undefined, {
      onSuccess: (assessment) => navigate(routes.assessment(languageId, assessment.id)),
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <AiButton variant="ghost" disabled={startAssessment.isPending}>
          <RotateCcw aria-hidden /> Start a new quiz
        </AiButton>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Start a new quiz?</AlertDialogTitle>
          <AlertDialogDescription>
            Your unfinished quiz will be stopped. It stays in your attempts but can't be submitted and doesn't
            count.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep the unfinished one</AlertDialogCancel>
          <AlertDialogAction onClick={startNew}>Start a new quiz</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

import { RefreshCw } from 'lucide-react';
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

// "Rewrite this lesson", with a confirmation: the current AI-written lesson is replaced.
export function RewriteLessonDialog({ onConfirm }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <AiButton variant="ghost" size="sm" className="text-muted-foreground">
          <RefreshCw aria-hidden /> Rewrite this lesson
        </AiButton>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Rewrite this lesson?</AlertDialogTitle>
          <AlertDialogDescription>
            The AI will write a new version (usually 10–60 s). The current one will be replaced.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep this one</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Rewrite</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

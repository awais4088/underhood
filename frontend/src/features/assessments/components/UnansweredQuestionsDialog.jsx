import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// Confirms submitting a quiz with unanswered questions (they score 0).
export function UnansweredQuestionsDialog({ open, onOpenChange, unansweredCount, onConfirm }) {
  const questions = unansweredCount === 1 ? '1 question is' : `${unansweredCount} questions are`;
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Submit with unanswered questions?</AlertDialogTitle>
          <AlertDialogDescription>
            {questions} unanswered and will score 0. Submit anyway?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep answering</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Submit anyway</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

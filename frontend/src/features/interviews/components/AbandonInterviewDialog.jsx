import { Ban, Loader2 } from 'lucide-react';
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
import { Button } from '@/components/ui/button';

// Confirms abandoning the interview. `isAbandoning` shows progress while the request runs.
export function AbandonInterviewDialog({ onConfirm, disabled, isAbandoning }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={disabled || isAbandoning}>
          {isAbandoning ? <Loader2 className="animate-spin" /> : <Ban />}
          {isAbandoning ? 'Abandoning…' : 'Abandon'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Abandon this interview?</AlertDialogTitle>
          <AlertDialogDescription>
            It stays in your history but won't be scored or count toward your evaluation. You can start a new
            interview on these concepts at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep going</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Abandon interview</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

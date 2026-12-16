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

// Confirms ending the interview without a score (API: abandon). `isAbandoning` shows progress while the
// request runs.
export function AbandonInterviewDialog({ onConfirm, disabled, isAbandoning }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={disabled || isAbandoning}>
          {isAbandoning ? <Loader2 className="animate-spin" /> : <Ban />}
          {isAbandoning ? 'Ending…' : 'End without scoring'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>End this interview without scoring?</AlertDialogTitle>
          <AlertDialogDescription>
            It stays in your history as stopped, but it won't be scored or count toward your track score. You
            can start a new interview on these topics at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep going</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>End without scoring</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

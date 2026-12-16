import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useDeleteAccount } from '../hooks';
import { canConfirmDeletion } from '../utils';
import { PasswordField } from './PasswordField';
import { SubmitButton } from './SubmitButton';

// "Delete account": explains that everything goes for good and asks for the password. On success the
// learner is signed out and sent to the landing page.
export function DeleteAccountDialog() {
  const [isOpen, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const deleteAccount = useDeleteAccount();
  const [shakeSignal, setShakeSignal] = useState(0);
  const isWrongPassword = deleteAccount.error?.code === 'invalid_credentials';

  const handleOpenChange = (open) => {
    if (deleteAccount.isPending) return;
    setOpen(open);
    if (!open) {
      setPassword('');
      deleteAccount.reset();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canConfirmDeletion(password, deleteAccount.isPending)) return;
    deleteAccount.mutate(
      { password },
      {
        onSuccess: () => toast('Your account and data were deleted.'),
        onError: () => setShakeSignal((signal) => signal + 1),
      },
    );
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <Trash2 aria-hidden /> Delete account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account and all your learning data: progress, quiz and interview
              results, practice answers and your learning profile. It can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <PasswordField
            id="delete-account-password"
            label="Enter your password to confirm"
            autoComplete="current-password"
            value={password}
            invalid={isWrongPassword}
            shakeSignal={shakeSignal}
            onChange={(event) => {
              if (deleteAccount.error) deleteAccount.reset();
              setPassword(event.target.value);
            }}
          />
          <ErrorBanner error={deleteAccount.error} title="Couldn't delete your account" />
          <AlertDialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <SubmitButton
              isPending={deleteAccount.isPending}
              pendingLabel="Deleting…"
              disabled={!canConfirmDeletion(password, false)}
              className="w-auto bg-foreground px-5 text-background shadow-none hover:bg-foreground/90"
            >
              Delete my account
            </SubmitButton>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

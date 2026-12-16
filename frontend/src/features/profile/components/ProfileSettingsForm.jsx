import { Info } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/features/auth/components/SubmitButton';
import { useCurrentUser } from '@/features/auth/hooks';
import { useProfileSettingsForm } from '../hooks';
import { AboutField } from './AboutField';
import { ProfileChips } from './ProfileChips';
import { SettingsFollowUp } from './SettingsFollowUp';
import { UnsavedChangesGuard } from './UnsavedChangesGuard';

// The learning profile in Settings: the learner's own words, the AI's sentence about them and the level,
// goal and focus chips. Saving changed words has the AI read them again first (useProfileSettingsForm);
// leaving with unsaved changes asks first.
export function ProfileSettingsForm() {
  const user = useCurrentUser();
  const form = useProfileSettingsForm();
  const { values, followUp } = form;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (followUp) form.answerFollowUp();
    else if (form.canSave) form.submit();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <AboutField
        value={values.about}
        onChange={form.setAbout}
        hasSavedWords={Boolean(user.profile?.about)}
      />
      {followUp && (
        <SettingsFollowUp
          question={followUp.conversation.at(-1).content}
          reply={followUp.reply}
          onReplyChange={form.setReply}
          onSubmit={form.answerFollowUp}
        />
      )}
      <div className="space-y-3">
        <p className="text-sm font-medium">What we took from it</p>
        {values.summary && <p className="text-sm text-pretty text-muted-foreground">{values.summary}</p>}
        <ProfileChips values={values} onChange={form.setChip} />
      </div>
      {form.isAiUnavailable && (
        <p className="flex items-start gap-2 rounded-lg border border-dashed p-3 text-sm" role="status">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          The AI can't read your words right now. Check the choices above, then save again to keep them as
          they are.
        </p>
      )}
      <ErrorBanner error={form.error} title="Couldn't save your profile" />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          isPending={form.isBusy}
          pendingLabel="Saving…"
          disabled={followUp ? !followUp.reply.trim() : !form.canSave}
          className="w-auto px-6"
        >
          {followUp ? 'Answer and save' : 'Save changes'}
        </SubmitButton>
        {form.isDirty && (
          <>
            <Button type="button" variant="ghost" onClick={form.discard}>
              Discard
            </Button>
            <p className="text-sm text-muted-foreground" role="status">
              You have unsaved changes.
            </p>
          </>
        )}
      </div>
      <UnsavedChangesGuard when={form.isDirty && !form.isBusy} />
    </form>
  );
}

import { useState } from 'react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/features/auth/components/SubmitButton';
import { useCurrentUser } from '@/features/auth/hooks';
import { PROFILE_QUESTIONS } from '../constants';
import { useSaveProfile } from '../hooks';
import { hasProfileChanges, isProfileComplete, profileFormValues } from '../utils';
import { NotesField } from './NotesField';
import { ProfileQuestionFields } from './ProfileQuestionFields';
import { UnsavedChangesGuard } from './UnsavedChangesGuard';

// The learning profile in Settings: every question at once (compact cards), prefilled. Save is enabled
// only with changes; leaving with unsaved changes asks first.
export function ProfileSettingsForm() {
  const user = useCurrentUser();
  const [values, setValues] = useState(() => profileFormValues(user.profile));
  const saveProfile = useSaveProfile();
  const isDirty = hasProfileChanges(values, user.profile);

  const setValue = (field, value) => setValues((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    saveProfile.mutate(values, {
      onSuccess: (savedUser) => {
        setValues(profileFormValues(savedUser.profile));
        toast.success('Learning profile saved');
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {PROFILE_QUESTIONS.map((question) => (
        <fieldset key={question.field} className="space-y-3">
          <legend id={`settings-${question.field}`} className="mb-3 text-sm font-medium">
            {question.title}
          </legend>
          <ProfileQuestionFields
            question={question}
            values={values}
            onChange={setValue}
            headingId={`settings-${question.field}`}
            size="compact"
          />
        </fieldset>
      ))}
      <NotesField value={values.notes} onChange={(value) => setValue('notes', value)} />
      <ErrorBanner error={saveProfile.error} title="Couldn't save your profile" />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          isPending={saveProfile.isPending}
          pendingLabel="Saving…"
          disabled={!isDirty || !isProfileComplete(values)}
          className="w-auto px-6"
        >
          Save changes
        </SubmitButton>
        {isDirty && (
          <>
            <Button type="button" variant="ghost" onClick={() => setValues(profileFormValues(user.profile))}>
              Discard
            </Button>
            <p className="text-sm text-muted-foreground" role="status">
              You have unsaved changes.
            </p>
          </>
        )}
      </div>
      <UnsavedChangesGuard when={isDirty && !saveProfile.isPending} />
    </form>
  );
}

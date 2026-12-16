import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/features/auth/components/SubmitButton';
import { EMPTY_PROFILE, PROFILE_QUESTIONS, PROFILE_REASSURANCE } from '../constants';
import { useSaveProfile } from '../hooks';
import { isAnswered } from '../utils';
import { NotesField } from './NotesField';
import { OnboardingProgress } from './OnboardingProgress';
import { ProfileQuestionFields } from './ProfileQuestionFields';

// The learning profile, one question per screen, with the optional note on the last one. Saving it
// updates the user, and the onboarding page then moves on.
export function OnboardingFlow() {
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState(EMPTY_PROFILE);
  const saveProfile = useSaveProfile();
  const question = PROFILE_QUESTIONS[stepIndex];
  const isLastStep = stepIndex === PROFILE_QUESTIONS.length - 1;
  const canContinue = isAnswered(values, question.field);
  const headingId = `onboarding-${question.field}`;
  const headingRef = useRef(null);
  const hasMovedRef = useRef(false);

  // Moving to another step puts focus on its question, so screen readers announce it.
  useEffect(() => {
    if (hasMovedRef.current) headingRef.current?.focus();
    hasMovedRef.current = true;
  }, [stepIndex]);

  const setValue = (field, value) => setValues((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canContinue) return;
    if (isLastStep) saveProfile.mutate(values);
    else setStepIndex((index) => index + 1);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <OnboardingProgress current={stepIndex + 1} total={PROFILE_QUESTIONS.length} />
      <div key={question.field} className="space-y-6 motion-safe:animate-rise">
        <div className="space-y-2">
          <h1
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-semibold tracking-tight text-balance outline-none"
          >
            {question.title}
          </h1>
          <p className="text-muted-foreground">{question.description ?? PROFILE_REASSURANCE}</p>
        </div>
        <ProfileQuestionFields
          question={question}
          values={values}
          onChange={setValue}
          headingId={headingId}
        />
        {isLastStep && <NotesField value={values.notes} onChange={(value) => setValue('notes', value)} />}
      </div>
      <ErrorBanner error={saveProfile.error} title="Couldn't save your answers" />
      <div className="flex items-center justify-between gap-3">
        {stepIndex > 0 ? (
          <Button type="button" variant="ghost" size="lg" onClick={() => setStepIndex((index) => index - 1)}>
            <ArrowLeft aria-hidden /> Back
          </Button>
        ) : (
          <span />
        )}
        <SubmitButton
          isPending={saveProfile.isPending}
          pendingLabel="Saving…"
          disabled={!canContinue}
          className="w-auto min-w-36 px-6"
        >
          {isLastStep ? 'Finish' : 'Continue'} {!isLastStep && <ArrowRight aria-hidden />}
        </SubmitButton>
      </div>
    </form>
  );
}

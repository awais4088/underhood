import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/features/auth/components/SubmitButton';
import { EMPTY_PROFILE, PROFILE_CHOICE_QUESTIONS, PROFILE_REASSURANCE } from '../constants';
import { isAnswered } from '../utils';
import { OnboardingProgress } from './OnboardingProgress';
import { ProfileQuestionFields } from './ProfileQuestionFields';

// The learning profile as choice cards, one question per screen (goal, experience, focus): the fallback of
// the onboarding chat when the AI can't read it. Calls `onComplete(values)` after the last question; the
// chat then shows the same summary card as after a conversation.
export function OnboardingFlow({ onComplete }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState(EMPTY_PROFILE);
  const question = PROFILE_CHOICE_QUESTIONS[stepIndex];
  const isLastStep = stepIndex === PROFILE_CHOICE_QUESTIONS.length - 1;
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
    if (isLastStep) onComplete({ goal: values.goal, experience: values.experience, focus: values.focus });
    else setStepIndex((index) => index + 1);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <OnboardingProgress current={stepIndex + 1} total={PROFILE_CHOICE_QUESTIONS.length} />
      <div key={question.field} className="space-y-6 motion-safe:animate-rise">
        <div className="space-y-2">
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-balance outline-none sm:text-3xl"
          >
            {question.title}
          </h2>
          <p className="text-muted-foreground">{question.description ?? PROFILE_REASSURANCE}</p>
        </div>
        <ProfileQuestionFields
          question={question}
          values={values}
          onChange={setValue}
          headingId={headingId}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        {stepIndex > 0 ? (
          <Button type="button" variant="ghost" size="lg" onClick={() => setStepIndex((index) => index - 1)}>
            <ArrowLeft aria-hidden /> Back
          </Button>
        ) : (
          <span />
        )}
        <SubmitButton isPending={false} disabled={!canContinue} className="w-auto min-w-36 px-6">
          Continue <ArrowRight aria-hidden />
        </SubmitButton>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { routes } from '@/lib/routes';
import { EMAIL_MAX_LENGTH, NAME_MAX_LENGTH } from '../constants';
import { useFormFields, useSignup } from '../hooks';
import { canSubmitSignup, validateSignup } from '../utils';
import { FormField } from './FormField';
import { PasswordField } from './PasswordField';
import { SubmitButton } from './SubmitButton';
import { TermsCheckbox } from './TermsCheckbox';

const INITIAL_VALUES = { name: '', email: '', password: '' };

// Name, email, password and the terms checkbox. The button stays disabled until the terms are accepted;
// field problems show inline, the server's answer (email taken, too many attempts) above the button.
export function SignupForm() {
  const signup = useSignup();
  const form = useFormFields(INITIAL_VALUES, validateSignup);
  const [hasAcceptedTerms, setAcceptedTerms] = useState(false);
  const { values, errors } = form;

  const isEmailTaken = signup.error?.code === 'email_taken';

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.submit() || !hasAcceptedTerms) return;
    signup.mutate({ ...values, acceptTerms: true }, { onError: form.shake });
  };

  const fieldProps = (field) => ({
    value: values[field],
    error: errors[field],
    shakeSignal: form.shakeSignal,
    onChange: (event) => {
      if (signup.error) signup.reset();
      form.setValue(field, event.target.value);
    },
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField
        id="signup-name"
        label="Name"
        autoComplete="name"
        maxLength={NAME_MAX_LENGTH}
        autoFocus
        {...fieldProps('name')}
      />
      <FormField
        id="signup-email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={EMAIL_MAX_LENGTH}
        {...fieldProps('email')}
        invalid={Boolean(errors.email) || isEmailTaken}
      />
      <PasswordField
        id="signup-password"
        autoComplete="new-password"
        showStrength
        {...fieldProps('password')}
      />
      <TermsCheckbox checked={hasAcceptedTerms} onCheckedChange={setAcceptedTerms} />
      <ErrorBanner error={signup.error} title="Couldn't create your account" />
      {isEmailTaken && (
        <p className="text-sm">
          <Link to={routes.login()} className="font-medium underline underline-offset-4">
            Sign in to your account
          </Link>
        </p>
      )}
      <SubmitButton
        isPending={signup.isPending}
        pendingLabel="Creating your account…"
        disabled={!canSubmitSignup(hasAcceptedTerms, false)}
      >
        Create account
      </SubmitButton>
    </form>
  );
}

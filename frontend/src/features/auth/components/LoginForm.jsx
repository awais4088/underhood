import { ErrorBanner } from '@/components/common/ErrorBanner';
import { EMAIL_MAX_LENGTH } from '../constants';
import { useFormFields, useLogin } from '../hooks';
import { validateLogin } from '../utils';
import { FormField } from './FormField';
import { PasswordField } from './PasswordField';
import { SubmitButton } from './SubmitButton';

const INITIAL_VALUES = { email: '', password: '' };

// Email and password. A wrong pair or too many attempts shows above the button.
export function LoginForm() {
  const login = useLogin();
  const form = useFormFields(INITIAL_VALUES, validateLogin);
  const { values, errors } = form;

  const isWrongPair = login.error?.code === 'invalid_credentials';

  const handleSubmit = (event) => {
    event.preventDefault();
    if (form.submit()) login.mutate(values, { onError: form.shake });
  };

  const fieldProps = (field) => ({
    value: values[field],
    error: errors[field],
    invalid: Boolean(errors[field]) || isWrongPair,
    shakeSignal: form.shakeSignal,
    onChange: (event) => {
      if (login.error) login.reset();
      form.setValue(field, event.target.value);
    },
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField
        id="login-email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="username"
        maxLength={EMAIL_MAX_LENGTH}
        autoFocus
        {...fieldProps('email')}
      />
      <PasswordField id="login-password" autoComplete="current-password" {...fieldProps('password')} />
      <ErrorBanner error={login.error} title="Couldn't sign you in" />
      <SubmitButton isPending={login.isPending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

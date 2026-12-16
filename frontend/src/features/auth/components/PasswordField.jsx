import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PASSWORD_MAX_LENGTH } from '../constants';
import { useShake } from '@/hooks/useShake';
import { cn } from '@/lib/utils';
import { FIELD_ERROR_CLASSES, FieldError } from './FieldError';
import { PasswordStrength } from './PasswordStrength';

// Password input with a show/hide toggle; `showStrength` adds the strength hint (sign-up). `invalid` and
// `shakeSignal` work as in FormField.
export function PasswordField({
  id,
  label = 'Password',
  value,
  error,
  invalid = Boolean(error),
  shakeSignal = 0,
  showStrength = false,
  ...inputProps
}) {
  const [isVisible, setVisible] = useState(false);
  const shakeRef = useShake(invalid ? shakeSignal : 0);
  const describedBy = [showStrength && !error && `${id}-strength`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div ref={shakeRef} className="relative">
        <Input
          id={id}
          type={isVisible ? 'text' : 'password'}
          value={value}
          maxLength={PASSWORD_MAX_LENGTH}
          className={cn('h-11 pr-11', FIELD_ERROR_CLASSES)}
          aria-invalid={invalid}
          aria-describedby={describedBy || undefined}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((visible) => !visible)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-pressed={isVisible}
        >
          {isVisible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          <span className="sr-only">{isVisible ? 'Hide password' : 'Show password'}</span>
        </button>
      </div>
      {showStrength && !error && <PasswordStrength id={`${id}-strength`} password={value} />}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

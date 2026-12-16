import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PASSWORD_MAX_LENGTH } from '../constants';
import { FieldError } from './FieldError';
import { PasswordStrength } from './PasswordStrength';

// Password input with a show/hide toggle; `showStrength` adds the strength hint (sign-up).
export function PasswordField({ id, label = 'Password', value, error, showStrength = false, ...inputProps }) {
  const [isVisible, setVisible] = useState(false);
  const describedBy = [showStrength && !error && `${id}-strength`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? 'text' : 'password'}
          value={value}
          maxLength={PASSWORD_MAX_LENGTH}
          className="h-11 pr-11"
          aria-invalid={Boolean(error)}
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

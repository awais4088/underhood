import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useShake } from '@/hooks/useShake';
import { cn } from '@/lib/utils';
import { FIELD_ERROR_CLASSES, FieldError } from './FieldError';

// A labeled text input with its inline error. `invalid` marks the field red without a message (the
// server's answer explains it); `shakeSignal` shakes it on each failed submit. Extra props go to the input.
export function FormField({
  id,
  label,
  error,
  invalid = Boolean(error),
  shakeSignal = 0,
  hint,
  ...inputProps
}) {
  const shakeRef = useShake(invalid ? shakeSignal : 0);
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div ref={shakeRef}>
        <Input
          id={id}
          className={cn('h-11', FIELD_ERROR_CLASSES)}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          {...inputProps}
        />
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

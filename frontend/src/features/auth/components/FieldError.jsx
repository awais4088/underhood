import { CircleAlert } from 'lucide-react';

// Field-error styling for inputs: the one place the app uses red (`field-error`), so a field the user
// must fix stands out. Learning outcomes and other errors stay in track or neutral colors.
export const FIELD_ERROR_CLASSES =
  'aria-invalid:border-field-error aria-invalid:ring-[3px] aria-invalid:ring-field-error/20 dark:aria-invalid:ring-field-error/30 aria-invalid:focus-visible:border-field-error aria-invalid:focus-visible:ring-field-error/30';

// The inline error under a field, in the field-error red with an alert icon.
export function FieldError({ id, error }) {
  if (!error) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm font-medium text-field-error">
      <CircleAlert className="size-4 shrink-0" aria-hidden /> {error}
    </p>
  );
}

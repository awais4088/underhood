import { cn } from '@/lib/utils';

// Shown from this share of the limit on: below it, the count is just noise.
const SHOW_FROM_SHARE = 0.8;

// "850 / 1,000 characters" under a text field with a length limit, once the text gets close to the limit;
// link it with aria-describedby={id}.
export function CharacterCount({ id, length, maxLength, className }) {
  if (length < maxLength * SHOW_FROM_SHARE) return null;
  return (
    <p
      id={id}
      className={cn(
        'text-xs tabular-nums text-muted-foreground',
        length >= maxLength && 'text-destructive',
        className,
      )}
    >
      {length.toLocaleString()} / {maxLength.toLocaleString()} characters
    </p>
  );
}

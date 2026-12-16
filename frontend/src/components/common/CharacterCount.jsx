import { cn } from '@/lib/utils';

// "120 / 8,000 characters" under a text field with a length limit; link it with aria-describedby={id}.
export function CharacterCount({ id, length, maxLength, className }) {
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

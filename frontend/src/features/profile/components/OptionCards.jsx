import { Check } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

const SIZES = {
  large: { group: 'grid gap-3 sm:grid-cols-2', card: 'min-h-16 px-4 py-3.5 text-base' },
  compact: { group: 'grid gap-2 sm:grid-cols-2 lg:grid-cols-3', card: 'min-h-11 px-3 py-2.5 text-sm' },
};

// One profile question's answers as selectable cards (a radio group: arrow keys move, the whole card
// is clickable). `labelledBy` is the id of the question's heading. Used by onboarding and Settings.
export function OptionCards({ name, options, value, onChange, labelledBy, size = 'large' }) {
  const sizes = SIZES[size];
  return (
    <RadioGroup
      value={value ?? ''}
      onValueChange={onChange}
      aria-labelledby={labelledBy}
      className={sizes.group}
    >
      {options.map((option) => {
        const id = `${name}-${option.id}`;
        const isSelected = value === option.id;
        return (
          <label
            key={option.id}
            htmlFor={id}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl border bg-card font-medium shadow-xs transition-all',
              'hover:border-foreground/25 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
              isSelected && 'border-brand bg-brand/8 ring-1 ring-brand',
              sizes.card,
            )}
          >
            <RadioGroupItem id={id} value={option.id} className="sr-only" />
            <span className="flex-1">{option.label}</span>
            <span
              aria-hidden
              className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                isSelected && 'border-brand bg-brand text-brand-foreground',
              )}
            >
              {isSelected && <Check className="size-3.5" strokeWidth={3} />}
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}

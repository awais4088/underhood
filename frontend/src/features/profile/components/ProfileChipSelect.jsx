import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { PROFILE_CHIP_LABELS, PROFILE_QUESTIONS } from '../constants';

// One part of the profile (level, goal or focus) as a chip: "Level  Junior (1 to 3 years) ▾". A click
// opens the options (the same labels as the choice cards). Unset, it reads "Choose".
export function ProfileChipSelect({ field, value, onChange }) {
  const question = PROFILE_QUESTIONS.find((candidate) => candidate.field === field);
  const label = PROFILE_CHIP_LABELS[field];
  const selected = question.options.find((option) => option.id === value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'group inline-flex max-w-full items-center gap-2 rounded-full border bg-background py-1.5 pr-2.5 pl-3 text-left text-sm shadow-xs transition-colors outline-none',
          'hover:border-brand/50 hover:bg-brand/5 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:border-brand/60',
          !selected && 'border-dashed',
        )}
      >
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="min-w-0 truncate font-medium">{selected?.label ?? 'Choose'}</span>
        <ChevronDown
          className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
        <span className="sr-only">, change</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuLabel>{question.title}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value ?? ''} onValueChange={(next) => onChange(field, next)}>
          {question.options.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

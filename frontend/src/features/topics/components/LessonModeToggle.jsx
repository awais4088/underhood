import { LESSON_READING_MODES } from '../constants';
import { cn } from '@/lib/utils';

const MODES = [
  { value: LESSON_READING_MODES.SECTIONS, label: 'Section by section' },
  { value: LESSON_READING_MODES.ALL, label: 'Show all' },
];

// Switch between reading one section at a time and the whole lesson.
export function LessonModeToggle({ mode, onChange }) {
  return (
    <div role="group" aria-label="Reading mode" className="inline-flex rounded-lg bg-muted p-0.5 text-sm">
      {MODES.map((option) => {
        const isSelected = option.value === mode;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-md px-2.5 py-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isSelected
                ? 'bg-background font-medium shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

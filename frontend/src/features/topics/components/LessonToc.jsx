import { cn } from '@/lib/utils';

// "On this page": the lesson's sections, the current one highlighted. Wide screens only (xl);
// LessonSectionSelect replaces it below that.
export function LessonToc({ sections, activeIndex, onSelect }) {
  if (sections.length < 2) return null;
  return (
    <nav aria-label="On this page" className="hidden xl:block">
      <div className="sticky top-32 max-h-[calc(100svh-9rem)] overflow-y-auto pb-4">
        <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">On this page</p>
        <ol className="space-y-0.5 border-l text-sm">
          {sections.map((section, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    '-ml-px block w-full border-l-2 py-1 pr-2 pl-3 text-left leading-snug transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'border-track font-medium text-foreground'
                      : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  {section.title}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

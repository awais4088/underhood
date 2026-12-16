import { cn } from '@/lib/utils';
import { ROADMAP_FILTERS } from '../constants';

// Category filter chips of the curriculum tree. Only filters that match at least one module are shown.
export function CurriculumFilter({ modules, selectedFilterId, onSelect }) {
  const presentCategories = new Set(modules.map((module) => module.category));
  const availableFilters = ROADMAP_FILTERS.filter(
    (filter) => !filter.categories || filter.categories.some((category) => presentCategories.has(category)),
  );

  return (
    <div role="group" aria-label="Filter modules by category" className="flex flex-wrap gap-1">
      {availableFilters.map((filter) => {
        const isSelected = filter.id === selectedFilterId;
        return (
          <button
            key={filter.id}
            type="button"
            aria-pressed={isSelected}
            title={filter.title}
            onClick={() => onSelect(filter.id)}
            className={cn(
              'rounded-full border px-2 py-0.5 text-xs transition-colors max-md:px-2.5 max-md:py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
              isSelected
                ? 'border-transparent bg-sidebar-primary text-sidebar-primary-foreground'
                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent',
            )}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}

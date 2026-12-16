import { Button } from '@/components/ui/button';
import { ROADMAP_FILTERS } from '../constants';

// Category filter chips. Only filters that match at least one module are shown.
export function RoadmapFilter({ modules, selectedFilterId, onSelect }) {
  const presentCategories = new Set(modules.map((module) => module.category));
  const availableFilters = ROADMAP_FILTERS.filter(
    (filter) => !filter.categories || filter.categories.some((category) => presentCategories.has(category)),
  );

  return (
    <div role="group" aria-label="Filter modules by category" className="flex flex-wrap gap-2">
      {availableFilters.map((filter) => (
        <Button
          key={filter.id}
          size="sm"
          variant={filter.id === selectedFilterId ? 'default' : 'outline'}
          aria-pressed={filter.id === selectedFilterId}
          onClick={() => onSelect(filter.id)}
        >
          {filter.label}
        </Button>
      ))}
    </div>
  );
}

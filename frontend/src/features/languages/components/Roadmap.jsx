import { useState } from 'react';
import { Accordion } from '@/components/ui/accordion';
import { ROADMAP_FILTERS } from '../constants';
import { moduleAnchorId } from '../utils';
import { RoadmapFilter } from './RoadmapFilter';
import { RoadmapModule } from './RoadmapModule';

const ALL_FILTER_ID = ROADMAP_FILTERS[0].id;

// The track's modules in learning order, filterable by category.
// The module containing the next recommended topic starts open.
export function Roadmap({ languageId, modules, nextTopicId }) {
  const [selectedFilterId, setSelectedFilterId] = useState(ALL_FILTER_ID);
  const [openModuleIds, setOpenModuleIds] = useState(() => {
    const nextModule = modules.find((module) =>
      module.topics.some((topic) => topic.topic_id === nextTopicId),
    );
    return nextModule ? [nextModule.id] : [];
  });

  const selectedFilter = ROADMAP_FILTERS.find((filter) => filter.id === selectedFilterId);
  const visibleModules = modules
    .map((module, index) => ({ module, position: index + 1 }))
    .filter(
      ({ module }) => !selectedFilter.categories || selectedFilter.categories.includes(module.category),
    );

  // Open a module (e.g. a prerequisite) and scroll to it, clearing the filter if it hides it.
  function showModule(moduleId) {
    setSelectedFilterId(ALL_FILTER_ID);
    setOpenModuleIds((current) => (current.includes(moduleId) ? current : [...current, moduleId]));
    requestAnimationFrame(() =>
      document
        .getElementById(moduleAnchorId(moduleId))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }

  return (
    <div className="space-y-3">
      <RoadmapFilter modules={modules} selectedFilterId={selectedFilterId} onSelect={setSelectedFilterId} />
      <Accordion
        type="multiple"
        value={openModuleIds}
        onValueChange={setOpenModuleIds}
        className="rounded-lg border px-4"
      >
        {visibleModules.map(({ module, position }) => (
          <RoadmapModule
            key={module.id}
            languageId={languageId}
            module={module}
            position={position}
            onShowModule={showModule}
          />
        ))}
      </Accordion>
    </div>
  );
}

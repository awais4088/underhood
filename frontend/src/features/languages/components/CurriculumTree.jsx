import { useEffect, useMemo, useRef } from 'react';
import { Lock, Search } from 'lucide-react';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  useSidebar,
} from '@/components/ui/sidebar';
import { useCurriculumTree } from '../hooks';
import { categoryFilters, filterCurriculum } from '../utils';
import { CurriculumFilter } from './CurriculumFilter';
import { CurriculumModule } from './CurriculumModule';

// The track's modules (or a personal path's stages, `unit`) and topics in learning order, with search and
// category filter (modules only: a path's stages follow the learner's order, not categories). While searching, every
// module with a match is expanded. The current topic is scrolled into view.
export function CurriculumTree({ languageId, modules, currentTopicId, unit }) {
  const { openModuleIds, setOpenModuleIds, filterId, setFilterId, searchText, setSearchText } =
    useCurriculumTree();
  const { openMobile } = useSidebar();
  const listRef = useRef(null);

  const filters = useMemo(() => categoryFilters(modules), [modules]);
  const showsFilters = unit.lower === 'module' && filters.length > 1;
  const selectedFilter = showsFilters ? filters.find((filter) => filter.id === filterId) : undefined;
  const visibleModules = filterCurriculum(modules, selectedFilter, searchText);
  const isSearching = searchText.trim() !== '';

  useEffect(() => {
    // Wait a frame so a module that just opened has rendered its topics.
    const frame = requestAnimationFrame(() => {
      const topic = listRef.current?.querySelector('[data-current-topic]');
      const scroller = topic?.closest('[data-sidebar="content"]');
      if (!topic || !scroller) return;
      const offset = topic.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      if (offset < 0 || offset > scroller.clientHeight - 40) {
        scroller.scrollTop += offset - scroller.clientHeight / 3;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [currentTopicId, openMobile]);

  function setModuleOpen(moduleId, isOpen) {
    setOpenModuleIds((ids) => (isOpen ? [...ids, moduleId] : ids.filter((id) => id !== moduleId)));
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel asChild>
        <h2>{unit.lower === 'stage' ? 'Your learning path' : 'Curriculum'}</h2>
      </SidebarGroupLabel>
      <SidebarGroupContent className="space-y-2">
        <p className="px-2 text-xs leading-snug text-sidebar-foreground/70">
          <Lock className="inline size-3 align-[-1px]" aria-hidden />
          <span className="sr-only">A lock</span> marks a topic that isn't unlocked yet. Pass a topic's quiz
          to unlock the next one.
        </p>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <SidebarInput
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search topics"
            aria-label="Search topics"
            className="pl-8"
          />
        </div>
        {showsFilters && (
          <CurriculumFilter filters={filters} selectedFilterId={filterId} onSelect={setFilterId} />
        )}
        {visibleModules.length === 0 ? (
          <p className="px-2 py-4 text-sm text-muted-foreground" role="status">
            No topics match {isSearching ? `"${searchText.trim()}"` : 'this filter'}.
          </p>
        ) : (
          <SidebarMenu ref={listRef} aria-label={`${unit.plural} and topics`}>
            {visibleModules.map(({ module, position, topics }) => (
              <CurriculumModule
                key={module.id}
                languageId={languageId}
                module={module}
                position={position}
                topics={topics}
                isOpen={isSearching || openModuleIds.includes(module.id)}
                onOpenChange={(isOpen) => setModuleOpen(module.id, isOpen)}
                currentTopicId={currentTopicId}
                unitWord={unit.lower}
              />
            ))}
          </SidebarMenu>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

import { useCallback, useMemo, useState } from 'react';
import { useSidebar } from '@/components/ui/sidebar';
import { ALL_FILTER_ID } from '../constants';
import { CurriculumTreeContext } from '../hooks';
import { moduleAnchorId } from '../utils';

const addId = (ids, id) => (!id || ids.includes(id) ? ids : [...ids, id]);

// State of the curriculum tree in the track sidebar. The module of the current topic opens whenever the
// topic changes; `revealModule` opens the sidebar, clears the filters and scrolls to a module.
export function CurriculumTreeProvider({ currentModuleId, children }) {
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  const [openModuleIds, setOpenModuleIds] = useState(() => addId([], currentModuleId));
  const [filterId, setFilterId] = useState(ALL_FILTER_ID);
  const [searchText, setSearchText] = useState('');
  const [expandedForModuleId, setExpandedForModuleId] = useState(currentModuleId);

  // Open the current topic's module when navigating to a topic in another module.
  if (currentModuleId !== expandedForModuleId) {
    setExpandedForModuleId(currentModuleId);
    setOpenModuleIds((ids) => addId(ids, currentModuleId));
  }

  const revealModule = useCallback(
    (moduleId) => {
      setFilterId(ALL_FILTER_ID);
      setSearchText('');
      setOpenModuleIds((ids) => addId(ids, moduleId));
      if (isMobile) setOpenMobile(true);
      else setOpen(true);
      // Wait for the sidebar (or the mobile sheet) to render the module.
      setTimeout(() => {
        const element = document.getElementById(moduleAnchorId(moduleId));
        const scroller = element?.closest('[data-sidebar="content"]');
        if (scroller) {
          const offset = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
          scroller.scrollTo({ top: scroller.scrollTop + offset - 8, behavior: 'smooth' });
        }
        element?.querySelector('button')?.focus({ preventScroll: true });
      }, 250);
    },
    [isMobile, setOpen, setOpenMobile],
  );

  const value = useMemo(
    () => ({
      openModuleIds,
      setOpenModuleIds,
      filterId,
      setFilterId,
      searchText,
      setSearchText,
      revealModule,
    }),
    [openModuleIds, filterId, searchText, revealModule],
  );

  return <CurriculumTreeContext.Provider value={value}>{children}</CurriculumTreeContext.Provider>;
}

import { useMemo, useRef, useState } from 'react';
import { Markdown } from '@/components/common/Markdown';
import { SelectionAskMentor } from '@/features/mentor/components/SelectionAskMentor';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { LESSON_READING_MODE_STORAGE_KEY, LESSON_READING_MODES } from '../constants';
import { useActiveSection } from '../hooks';
import { splitLessonSections } from '../utils';
import { LessonCompleteCard } from './LessonCompleteCard';
import { LessonModeToggle } from './LessonModeToggle';
import { LessonSectionPager } from './LessonSectionPager';
import { LessonSectionSelect } from './LessonSectionSelect';
import { LessonToc } from './LessonToc';

const sectionElementId = (sectionId) => `lesson-${sectionId}`;

// The lesson, split into sections at its ## headings. "Section by section" (default) shows one section
// with Previous/Next; "Show all" shows the whole lesson. The mode is remembered. An "On this page" list
// sits on the right on wide screens (a menu above the text otherwise). Render with key={topicId}.
export function LessonReader({ languageId, concept, content, onOpenTab }) {
  const sections = useMemo(() => splitLessonSections(content), [content]);
  const [mode, setMode] = useLocalStorage(LESSON_READING_MODE_STORAGE_KEY, LESSON_READING_MODES.SECTIONS);
  const [sectionIndex, setSectionIndex] = useState(0);
  const topRef = useRef(null);
  const showAll = mode === LESSON_READING_MODES.ALL || sections.length < 2;
  const activeIdInAllMode = useActiveSection(
    showAll ? sections.map((section) => sectionElementId(section.id)) : [],
  );

  const currentIndex = Math.min(sectionIndex, Math.max(sections.length - 1, 0));
  const activeIndex = showAll
    ? Math.max(
        0,
        sections.findIndex((section) => sectionElementId(section.id) === activeIdInAllMode),
      )
    : currentIndex;
  const isLastSection = currentIndex === sections.length - 1;

  function goToSection(index) {
    if (showAll) {
      document.getElementById(sectionElementId(sections[index].id))?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setSectionIndex(index);
    topRef.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div ref={topRef} className="scroll-mt-32 xl:grid xl:grid-cols-[minmax(0,1fr)_15rem] xl:gap-10">
      <div className="mx-auto w-full max-w-[72ch] min-w-0 space-y-6 xl:mx-0 xl:max-w-[76ch]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {showAll ? `${sections.length} sections` : `Section ${currentIndex + 1} of ${sections.length}`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <LessonSectionSelect sections={sections} activeIndex={activeIndex} onSelect={goToSection} />
            {sections.length > 1 && <LessonModeToggle mode={mode} onChange={setMode} />}
          </div>
        </div>
        <SelectionAskMentor>
          {showAll ? (
            <div className="space-y-10">
              {sections.map((section) => (
                <section key={section.id} id={sectionElementId(section.id)} className="scroll-mt-32">
                  <Markdown>{section.content}</Markdown>
                </section>
              ))}
            </div>
          ) : (
            <section aria-label={sections[currentIndex]?.title}>
              <Markdown>{sections[currentIndex]?.content}</Markdown>
            </section>
          )}
        </SelectionAskMentor>
        {!showAll && (
          <LessonSectionPager sections={sections} currentIndex={currentIndex} onSelect={goToSection} />
        )}
        {(showAll || isLastSection) && (
          <LessonCompleteCard languageId={languageId} concept={concept} onOpenTab={onOpenTab} />
        )}
      </div>
      <LessonToc sections={sections} activeIndex={activeIndex} onSelect={goToSection} />
    </div>
  );
}

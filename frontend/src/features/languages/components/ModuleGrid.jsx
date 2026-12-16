import { ROADMAP_FILTERS } from '../constants';
import { groupModulesBySection } from '../utils';
import { ModuleCard } from './ModuleCard';

// Every module of a track as cards, grouped by section (Core, Objects, Algorithms, …) in learning order.
export function ModuleGrid({ languageId, modules }) {
  const sections = groupModulesBySection(modules, ROADMAP_FILTERS);
  return (
    <section aria-labelledby="modules-heading" className="space-y-3">
      <div>
        <h2 id="modules-heading" className="text-lg font-semibold">
          Modules
        </h2>
        <p className="text-sm text-muted-foreground">
          Quizzes unlock in order: pass a topic's quiz to unlock the next one; complete a module to unlock the
          modules that build on it. Lessons are always open.
        </p>
      </div>
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`section-${section.id}`} className="space-y-1.5">
          <h3 id={`section-${section.id}`} className="text-sm font-medium text-muted-foreground">
            {section.title}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {section.modules.map(({ module, position }) => (
              <li key={module.id}>
                <ModuleCard languageId={languageId} module={module} position={position} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

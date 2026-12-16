import { ROADMAP_FILTERS } from '../constants';
import { groupModulesBySection } from '../utils';
import { ModuleCard } from './ModuleCard';

// Every module of a track as cards, grouped by section (Core, OOP, DSA, …) in learning order.
export function ModuleGrid({ languageId, modules }) {
  const sections = groupModulesBySection(modules, ROADMAP_FILTERS);
  return (
    <section aria-labelledby="modules-heading" className="space-y-3">
      <div>
        <h2 id="modules-heading" className="text-lg font-semibold">
          Modules
        </h2>
        <p className="text-sm text-muted-foreground">
          Modules open in order as you pass their topics. The sidebar lists every topic.
        </p>
      </div>
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`section-${section.id}`} className="space-y-1.5">
          <h3 id={`section-${section.id}`} className="text-sm font-medium text-muted-foreground">
            {section.label}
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

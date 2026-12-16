import { MODULE_CATEGORY_LABELS } from './constants';

// Readable label for a module category; unknown categories are title-cased ("new-thing" -> "New Thing").
export function moduleCategoryLabel(category) {
  return (
    MODULE_CATEGORY_LABELS[category] ??
    category
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}

// DOM id of a module in the curriculum tree (track sidebar), used to scroll to it.
export const moduleAnchorId = (moduleId) => `module-${moduleId}`;

// Every topic of a track's curriculum, in learning order.
export const flattenTopics = (modules) => modules.flatMap((module) => module.topics);

// The topic to open when entering a module: the first open topic not passed yet, else the first topic.
export function moduleEntryTopic(module) {
  return (
    module.topics.find((topic) => topic.unlocked && !topic.assessment_passed) ?? module.topics[0] ?? null
  );
}

// The module (with its 1-based position) that contains a topic, or null.
export function findTopicModule(modules, topicId) {
  const index = modules.findIndex((module) => module.topics.some((topic) => topic.topic_id === topicId));
  return index === -1 ? null : { module: modules[index], position: index + 1 };
}

// Modules and topics shown in the curriculum tree for a category filter (ROADMAP_FILTERS) and a search
// text. Returns [{ module, position, topics }]: `position` is the module's number in the full track, and
// with a search only modules with matching topic titles are kept, with just those topics.
export function filterCurriculum(modules, filter, searchText = '') {
  const query = searchText.trim().toLowerCase();
  return modules
    .map((module, index) => ({ module, position: index + 1 }))
    .filter(({ module }) => !filter?.categories || filter.categories.includes(module.category))
    .map((entry) => ({
      ...entry,
      topics: query
        ? entry.module.topics.filter((topic) => topic.title.toLowerCase().includes(query))
        : entry.module.topics,
    }))
    .filter((entry) => !query || entry.topics.length > 0);
}

// Modules grouped like the category filters (Core, OOP, DSA, …) in learning order of each group's first
// module. `filters` is ROADMAP_FILTERS; modules whose category no filter lists go into "Other".
// Returns [{ id, label, modules: [{ module, position }] }] without empty groups.
export function groupModulesBySection(modules, filters) {
  const sections = filters
    .filter((filter) => filter.categories)
    .map((filter) => ({ id: filter.id, label: filter.label, categories: filter.categories, modules: [] }));
  const other = { id: 'other', label: 'Other', categories: [], modules: [] };

  modules.forEach((module, index) => {
    const section = sections.find((candidate) => candidate.categories.includes(module.category)) ?? other;
    section.modules.push({ module, position: index + 1 });
  });

  return [...sections, other]
    .filter((section) => section.modules.length > 0)
    .sort((first, second) => first.modules[0].position - second.modules[0].position)
    .map(({ id, label, modules: sectionModules }) => ({ id, label, modules: sectionModules }));
}

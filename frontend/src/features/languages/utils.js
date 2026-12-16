import { ALL_FILTER, CATEGORY_FILTER_GROUPS, MODULE_CATEGORY_LABELS, TRACK_KIND_LABELS } from './constants';

const titleCase = (text) =>
  text
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

// Readable label for a module category; unknown categories are title-cased ("new-thing" -> "New Thing").
export const moduleCategoryLabel = (category) => MODULE_CATEGORY_LABELS[category] ?? titleCase(category);

// The category filters of a track, from the categories its modules use: "All" first, then one filter
// per group (CATEGORY_FILTER_GROUPS) or per ungrouped category, in the learning order of their first
// module. Returns [{ id, label, title, categories }] (`categories` null for "All").
export function categoryFilters(modules) {
  const filters = [ALL_FILTER];
  for (const { category } of modules) {
    const label = moduleCategoryLabel(category);
    const group = CATEGORY_FILTER_GROUPS[category] ?? { id: category, label, title: label };
    const existing = filters.find((filter) => filter.id === group.id);
    if (!existing) filters.push({ ...group, categories: [category] });
    else if (!existing.categories.includes(category)) existing.categories.push(category);
  }
  return filters;
}

// Tracks grouped by kind for lists and switchers: [{ kind, label, tracks }] in TRACK_KIND_LABELS order
// (Languages, then Skills), unknown kinds after them; empty groups are left out. Tracks keep their order.
export function groupTracksByKind(tracks) {
  const kinds = [...new Set([...Object.keys(TRACK_KIND_LABELS), ...tracks.map((track) => track.kind)])];
  return kinds
    .map((kind) => ({
      kind,
      label: TRACK_KIND_LABELS[kind] ?? titleCase(kind ?? 'other'),
      tracks: tracks.filter((track) => track.kind === kind),
    }))
    .filter((group) => group.tracks.length > 0);
}

// DOM id of a module in the curriculum tree (track sidebar), used to scroll to it.
export const moduleAnchorId = (moduleId) => `module-${moduleId}`;

// Every topic of a track's curriculum, in learning order.
export const flattenTopics = (modules) => modules.flatMap((module) => module.topics);

// One topic (with its progress) of a track's curriculum, or undefined.
export const findTopic = (modules, topicId) =>
  flattenTopics(modules).find((topic) => topic.topic_id === topicId);

// The topic to open when entering a module: the first open topic not complete yet, else the first topic.
export function moduleEntryTopic(module) {
  return (
    module.topics.find((topic) => topic.unlocked && !topic.assessment_passed) ?? module.topics[0] ?? null
  );
}

// Why a module is locked: "Unlocks when you complete “A” and “B”." (its prerequisites).
export function moduleUnlockHint(module) {
  const names = module.prerequisites.map((prerequisite) => `“${prerequisite.title}”`);
  if (names.length === 0) return 'Unlocks when you complete the modules before this one.';
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `Unlocks when you complete ${list}.`;
}

// The module (with its 1-based position) that contains a topic, or null.
export function findTopicModule(modules, topicId) {
  const index = modules.findIndex((module) => module.topics.some((topic) => topic.topic_id === topicId));
  return index === -1 ? null : { module: modules[index], position: index + 1 };
}

// Modules and topics shown in the curriculum tree for a category filter (categoryFilters) and a search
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

// Modules grouped like the category filters (Core, Objects, Algorithms, …) in learning order of each
// group's first module. `filters` is categoryFilters(modules); modules whose category no filter lists go into
// "Other". Returns [{ id, label, title, modules: [{ module, position }] }] without empty groups.
export function groupModulesBySection(modules, filters) {
  const sections = filters
    .filter((filter) => filter.categories)
    .map((filter) => ({ ...filter, modules: [] }));
  const other = { id: 'other', label: 'Other', title: 'Other', categories: [], modules: [] };

  modules.forEach((module, index) => {
    const section = sections.find((candidate) => candidate.categories.includes(module.category)) ?? other;
    section.modules.push({ module, position: index + 1 });
  });

  return [...sections, other]
    .filter((section) => section.modules.length > 0)
    .sort((first, second) => first.modules[0].position - second.modules[0].position)
    .map(({ id, label, title, modules: sectionModules }) => ({ id, label, title, modules: sectionModules }));
}

// Which page of a track a path points to ("/python/topics/gil?tab=quiz"), for "Continue where you left
// off": { languageId, page, id } with page one of TRACK_PAGES' keys, or null for a path outside a track.
export function parseTrackPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) return null;
  const [languageId, section, id] = path.split(/[?#]/)[0].split('/').slice(1).map(decodeURIComponent);
  if (!languageId) return null;
  if (!section) return { languageId, page: 'overview', id: null };
  const pages = {
    topics: 'topic',
    assessments: 'quiz',
    interviews: id ? 'interview' : 'interviews',
    progress: 'progress',
  };
  return pages[section] ? { languageId, page: pages[section], id: id ?? null } : null;
}

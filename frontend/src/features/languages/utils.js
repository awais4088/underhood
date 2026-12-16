import { ALL_FILTER, CATEGORY_FILTER_GROUPS, MODULE_CATEGORY_LABELS, TRACK_KIND_LABELS } from './constants';

const titleCase = (text) =>
  text
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

// Readable label for a module category; unknown categories are title-cased ("new-thing" -> "New Thing").
// Stages of a personal path may have none.
export const moduleCategoryLabel = (category) =>
  category ? (MODULE_CATEGORY_LABELS[category] ?? titleCase(category)) : '';

// The category filters of a track, from the categories its modules use: "All" first, then one filter
// per group (CATEGORY_FILTER_GROUPS) or per ungrouped category, in the learning order of their first
// module. Returns [{ id, label, title, categories }] (`categories` null for "All").
export function categoryFilters(modules) {
  const filters = [ALL_FILTER];
  for (const { category } of modules) {
    if (!category) continue;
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

// Why a module is locked: "Unlocks when you complete “A” and “B”." (its prerequisites). `unitWord` is
// "stage" in a personal path.
export function moduleUnlockHint(module, unitWord = 'module') {
  const names = (module.prerequisites ?? []).map((prerequisite) => `“${prerequisite.title}”`);
  if (names.length === 0) return `Unlocks when you complete the ${unitWord}s before this one.`;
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

const hasStartedTrack = (track) => track.completed_topics > 0 || track.learned_topics > 0;

// Real numbers for Home's summary, from the track list: tracks started, topics complete (quiz passed) and
// topics read. Zero means "not yet", so the summary hides it instead of showing a row of zeros.
export function summarizeTracks(tracks) {
  return {
    tracksStarted: tracks.filter(hasStartedTrack).length,
    topicsCompleted: tracks.reduce((sum, track) => sum + track.completed_topics, 0),
    topicsRead: tracks.reduce((sum, track) => sum + track.learned_topics, 0),
  };
}

// The track to suggest to a brand-new learner: the first one in display order (Languages first) that has
// a first topic. Null when there is none.
export const recommendedFirstTrack = (tracks) =>
  groupTracksByKind(tracks)
    .flatMap((group) => group.tracks)
    .find((track) => track.next_topic) ?? null;

// Whether the learner has done anything yet in any track.
export const hasAnyProgress = (tracks) => tracks.some(hasStartedTrack);

// Two letters for a track badge: the first two capitals of a camel-cased name ("JavaScript" -> "JS"),
// the initials of a two-word name ("Data Science" -> "DS"), else the first two letters ("Python" -> "Py"),
// so every track gets one without a lookup table.
export function trackMonogram(name) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length > 1) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  const capitals = words[0].match(/[A-Z]/g) ?? [];
  if (capitals.length >= 2) return capitals.slice(0, 2).join('');
  return `${words[0][0].toUpperCase()}${words[0][1] ?? ''}`;
}

// A track the learner has chosen. Internal users have every track; a list without `enrolled` (an older
// backend) counts as chosen, so nobody loses their tracks.
export const isEnrolled = (track, user) => Boolean(user?.is_internal) || track.enrolled !== false;

// The tracks a learner sees in lists, and the ones they can still add: { enrolled, others }.
export function splitTracksByEnrollment(tracks, user) {
  if (!tracks) return { enrolled: undefined, others: [] };
  return {
    enrolled: tracks.filter((track) => isEnrolled(track, user)),
    others: tracks.filter((track) => !isEnrolled(track, user)),
  };
}

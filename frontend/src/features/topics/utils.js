// Pure helpers for the topic page: splitting a lesson into sections and explaining why a topic is locked.

const H2_PATTERN = /^##\s+(.+?)\s*#*\s*$/;
const FENCE_PATTERN = /^\s*(```|~~~)/;
const HORIZONTAL_RULE_PATTERN = /^\s*([-*_])(\s*\1){2,}\s*$/;

// Markdown heading text without formatting: "**Why** `this`" -> "Why this".
export function plainHeadingText(markdown) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// URL-safe id from a heading: "2. Naming → History" -> "2-naming-history".
export function slugify(text) {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

// Drops blank lines and horizontal rules (---) at the start and end of a section.
function trimSectionLines(lines) {
  const isFiller = (line) => line.trim() === '' || HORIZONTAL_RULE_PATTERN.test(line);
  let start = 0;
  let end = lines.length;
  while (start < end && isFiller(lines[start])) start += 1;
  while (end > start && isFiller(lines[end - 1])) end -= 1;
  return lines.slice(start, end).join('\n');
}

// Splits a Markdown lesson into sections at each level-2 heading (## ...), ignoring headings inside
// code fences. Text before the first ## becomes an "Introduction" section, if there is any.
// Returns [{ id, title, content }]; `content` includes the section's own heading. A lesson without
// ## headings is one section.
export function splitLessonSections(markdown, { introTitle = 'Introduction' } = {}) {
  const sections = [];
  let current = { title: introTitle, lines: [] };
  let inFence = false;

  for (const line of (markdown ?? '').split(/\r?\n/)) {
    if (FENCE_PATTERN.test(line)) inFence = !inFence;
    const heading = inFence ? null : line.match(H2_PATTERN);
    if (heading) {
      sections.push(current);
      current = { title: plainHeadingText(heading[1]), lines: [line] };
    } else {
      current.lines.push(line);
    }
  }
  sections.push(current);

  const usedIds = new Map();
  return sections
    .map((section) => ({ title: section.title, content: trimSectionLines(section.lines) }))
    .filter((section) => section.content !== '')
    .map((section) => {
      const baseId = slugify(section.title);
      const count = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, count + 1);
      return { id: count === 0 ? baseId : `${baseId}-${count + 1}`, ...section };
    });
}

// The first topic of a module the learner still has to pass, following locked prerequisite modules
// back to one that is open. Returns { topic, module } or null.
function firstOpenTopicToPass(modulesById, module, visited = new Set()) {
  if (visited.has(module.id)) return null;
  visited.add(module.id);
  if (module.unlocked) {
    const topic = module.topics.find((candidate) => !candidate.assessment_passed);
    return topic ? { topic, module } : null;
  }
  for (const prerequisite of module.prerequisites) {
    const prerequisiteModule = modulesById.get(prerequisite.id);
    if (!prerequisiteModule || isModuleComplete(prerequisiteModule)) continue;
    const found = firstOpenTopicToPass(modulesById, prerequisiteModule, visited);
    if (found) return found;
  }
  return null;
}

const isModuleComplete = (module) => module.topics.every((topic) => topic.assessment_passed);

// Why a topic is locked and what to do about it, from the track's `modules` (language detail payload).
// - Its module is locked: the modules it waits for (`missingModules`) and the topic to pass next,
//   found by following the first incomplete prerequisite (and its own prerequisites, if locked too).
// - Its module is open: the earliest topic before it in the same module that isn't passed yet.
// Returns { reason: 'module' | 'topic', topic, module, missingModules } or null when nothing blocks it.
export function findUnlockBlocker(modules, topicId) {
  const modulesById = new Map(modules.map((module) => [module.id, module]));
  const module = modules.find((candidate) => candidate.topics.some((topic) => topic.topic_id === topicId));
  if (!module) return null;
  const topicIndex = module.topics.findIndex((topic) => topic.topic_id === topicId);
  if (module.topics[topicIndex].unlocked) return null;

  if (!module.unlocked) {
    const missingModules = module.prerequisites
      .map((prerequisite) => modulesById.get(prerequisite.id))
      .filter((prerequisite) => prerequisite && !isModuleComplete(prerequisite));
    const found = firstOpenTopicToPass(modulesById, module);
    return { reason: 'module', topic: found?.topic ?? null, module: found?.module ?? null, missingModules };
  }

  const earlierTopics = module.topics.slice(0, topicIndex);
  const topic = earlierTopics.find((candidate) => !candidate.assessment_passed) ?? earlierTopics.at(-1);
  return { reason: 'topic', topic: topic ?? null, module, missingModules: [] };
}

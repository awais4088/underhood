// Pure helpers for the topic page: splitting a lesson into sections, explaining why a topic is locked
// and choosing the next step.
import { ATTEMPT_STATUS } from '@/lib/constants';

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

const quoteList = (items) => items.map((item) => `“${item.title}”`).join(' and ');

// What a locked topic asks the learner to do, from findUnlockBlocker's result: `text`, one sentence
// naming the topic to complete first, and `detail`, why (only when the topic's module waits for other
// modules), or null.
export function unlockMessage(blocker) {
  const text = blocker?.topic
    ? `Complete “${blocker.topic.title}” to unlock it.`
    : 'Complete the topics before this one to unlock it.';
  const missingModules = blocker?.reason === 'module' ? blocker.missingModules : [];
  const detail = missingModules.length
    ? `Its module opens once ${missingModules.length === 1 ? 'the module' : 'the modules'} ${quoteList(missingModules)} ${missingModules.length === 1 ? 'is' : 'are'} complete.`
    : null;
  return { text, detail };
}

// Whether a topic has practice exercises: only hands-on topics do (code, commands, configuration).
// Conceptual topics are learned with the lesson, the quiz and interviews.
export const hasPractice = (concept) => concept.hands_on !== false;

// Where a learner stands on a topic and the one thing to do next (the topic path):
// - `state`: locked, not_started, ready_for_quiz, quiz_in_progress, quiz_failed, complete, interviewed
//   or interview_ready. A locked topic is fully locked (no lesson either): every step is 'locked'.
// - `steps`: the state of each step, { read, quiz, practice, interview }, each 'done', 'current',
//   'todo', 'optional' or 'locked'. A conceptual topic (hasPractice false) has no `practice` step.
// - `action`: the primary action: read, go_to_blocker, start_quiz, continue_quiz, retake_quiz,
//   start_interview, interview_again or next_topic.
// - `inProgressAttempt` / `lastAttempt`: the unfinished quiz, and the latest finished one.
// `concept` is the topic's concept payload; `attempts` its quiz attempts, newest first (or undefined
// while loading); `nextTopic` the next topic in the curriculum, if any.
export function topicNextStep(concept, attempts = [], { nextTopic = null } = {}) {
  const inProgressAttempt = attempts.find((attempt) => attempt.status === ATTEMPT_STATUS.IN_PROGRESS) ?? null;
  const lastAttempt = attempts.find((attempt) => attempt.status === ATTEMPT_STATUS.COMPLETED) ?? null;
  const read = concept.learned ? 'done' : 'todo';
  const withoutPractice = ({ practice, ...steps }) =>
    practice && hasPractice(concept) ? { ...steps, practice } : steps;
  const result = (state, action, steps) => ({
    state,
    action,
    inProgressAttempt,
    lastAttempt,
    steps: withoutPractice(steps),
  });

  if (!concept.unlocked) {
    return result('locked', 'go_to_blocker', {
      read: 'locked',
      quiz: 'locked',
      practice: 'locked',
      interview: 'locked',
    });
  }

  const open = { read, practice: 'optional' };
  if (concept.assessment_passed) {
    const afterQuiz = { ...open, quiz: 'done' };
    if (concept.status === 'interview_ready') {
      return result('interview_ready', nextTopic ? 'next_topic' : 'interview_again', {
        ...afterQuiz,
        interview: 'done',
      });
    }
    if (concept.status === 'interview_attempted') {
      return result('interviewed', 'interview_again', { ...afterQuiz, interview: 'current' });
    }
    return result('complete', 'start_interview', { ...afterQuiz, interview: 'current' });
  }

  const beforeQuiz = { ...open, interview: 'locked' };
  if (inProgressAttempt)
    return result('quiz_in_progress', 'continue_quiz', { ...beforeQuiz, quiz: 'current' });
  if (lastAttempt || concept.assessment.attempts > 0) {
    return result('quiz_failed', 'retake_quiz', { ...beforeQuiz, quiz: 'current' });
  }
  if (concept.learned) return result('ready_for_quiz', 'start_quiz', { ...beforeQuiz, quiz: 'current' });
  return result('not_started', 'read', { ...beforeQuiz, read: 'current', quiz: 'todo' });
}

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

// DOM id of a roadmap module, used to scroll to it.
export const moduleAnchorId = (moduleId) => `module-${moduleId}`;

// Every topic of a track's roadmap, in learning order.
export const flattenTopics = (modules) => modules.flatMap((module) => module.topics);

// URL builders for every page. Use these instead of writing paths by hand.

// Appends the query string for `params`, skipping empty values: withQuery('/a', { tab: 'x' }) -> '/a?tab=x'.
function withQuery(path, params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ).toString();
  return query ? `${path}?${query}` : path;
}

export const routes = {
  dashboard: () => '/',
  track: (languageId) => `/${languageId}`,
  // options.tab opens a tab of the topic page (TOPIC_TABS).
  topic: (languageId, topicId, { tab } = {}) => withQuery(`/${languageId}/topics/${topicId}`, { tab }),
  progress: (languageId) => `/${languageId}/progress`,
  assessment: (languageId, assessmentId) => `/${languageId}/assessments/${assessmentId}`,
  interviewCenter: (languageId) => `/${languageId}/interviews`,
  interview: (languageId, interviewId) => `/${languageId}/interviews/${interviewId}`,
};

// Parses a numeric record id from a URL param ("12" -> 12). Returns null for anything else ("12a", "-1", "1.5").
export function parseRecordId(param) {
  return /^\d+$/.test(param ?? '') ? Number(param) : null;
}

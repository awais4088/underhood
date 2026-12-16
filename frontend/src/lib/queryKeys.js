// Every React Query key lives here. All per-user progress data sits under ['languages', ...],
// so invalidating ['languages'] refreshes every progress view after any graded activity.
export const queryKeys = {
  // Backend status, including whether an AI provider is configured.
  health: ['health'],
  // Public track list for the landing page (no progress).
  catalog: ['catalog'],
  languages: {
    all: ['languages'],
    detail: (languageId) => ['languages', languageId],
    // The learner's personal learning path in a track (docs/LEARNING_PATHS.md).
    path: (languageId) => ['languages', languageId, 'path'],
    topic: (languageId, topicId) => ['languages', languageId, 'topics', topicId],
    topicAssessments: (languageId, topicId) => ['languages', languageId, 'topics', topicId, 'assessments'],
    topicChallenges: (languageId, topicId) => ['languages', languageId, 'topics', topicId, 'challenges'],
    interviews: (languageId, filters = {}) => ['languages', languageId, 'interviews', filters],
  },
  // Lessons don't depend on progress, so they live outside ['languages'] and aren't refetched.
  lesson: (languageId, topicId) => ['lessons', languageId, topicId],
  assessments: ['assessments'],
  assessment: (id) => ['assessments', id],
  interview: (id) => ['interviews', id],
  // Mutation keys of starting a quiz or an interview, so every button and notice for it shares its state.
  startAssessment: (languageId, topicId) => ['start-assessment', languageId, topicId],
  startInterview: (languageId) => ['start-interview', languageId],
  // Mutation key of mentor messages in one conversation, so its "thinking" state survives navigation.
  mentorChat: (languageId, topicId) => ['mentor', languageId, topicId ?? 'general'],
};

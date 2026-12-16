// URL builders shared by the feature api.js files.
export const languagePath = (languageId) => `/languages/${encodeURIComponent(languageId)}`;

export const topicPath = (languageId, topicId) =>
  `${languagePath(languageId)}/topics/${encodeURIComponent(topicId)}`;

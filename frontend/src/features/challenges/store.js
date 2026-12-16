// The last test run of each challenge, kept in memory for the browser session, so the results are
// still there after switching tabs or topics. Not server data, so it isn't in React Query.
const lastRuns = new Map();

export const getLastRun = (challengeId) => lastRuns.get(challengeId) ?? null;

export const saveLastRun = (challengeId, run) => lastRuns.set(challengeId, run);

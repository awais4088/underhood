// Maps a language's `editor.runner` id (from the backend) to an in-browser code runner.
// To support a new language, add a worker and an entry here: no other UI changes are needed.
//
// Every runner has the same interface:
//   run({ code, functionName, tests, onStatus }) -> Promise<{ results, stdout, error }>
//   results: [{ passed, actual, expected, error }]
//   onStatus(text) is optional; runners call it with progress such as "Loading the Python runtime…".
//   `error` holds problems with the code (syntax error, timeout); a rejected promise means the runner
//   itself failed (e.g. the runtime couldn't load) and its message is shown to the learner.
import { createJavaScriptRunner } from './javascriptRunner';
import { createPythonRunner } from './pythonRunner';

const RUNNER_FACTORIES = {
  javascript: createJavaScriptRunner,
  python: createPythonRunner,
};

const runnerCache = new Map();

// Returns the runner for an id, or null if code in that language can't run in the browser yet.
export function getRunner(runnerId) {
  if (!runnerId || !RUNNER_FACTORIES[runnerId]) return null;
  if (!runnerCache.has(runnerId)) runnerCache.set(runnerId, RUNNER_FACTORIES[runnerId]());
  return runnerCache.get(runnerId);
}

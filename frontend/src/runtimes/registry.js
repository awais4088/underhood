// Maps a track's `editor.runner` id (from the backend) to an in-browser runner.
// To support a new language, add a worker and an entry here: no other UI changes are needed.
//
// Every runner has the same interface:
//   run({ code, onStatus, ...challenge fields }) -> Promise<{ results, stdout, error }>
//   results: [{ passed, actual, expected, error }]
// What a runner reads from the challenge depends on its practice format (API `format`):
//   - function runners (javascript, python): functionName and tests ({ args, expected }).
//   - the query runner (sql): setup (SQL run first), tests ({ name, setup_sql, check_sql, expected_columns,
//     expected_rows }) and ordered; each result also has `name` and `reason`, and `actual`/`expected` are
//     { columns, rows }. The backend lists this runner id in QUERY_RUNNERS (app/content/schemas.py).
//   onStatus(text) is optional; runners call it with progress such as "Loading the Python runtime…".
//   `error` holds problems with the code (syntax error, timeout); a rejected promise means the runner
//   itself failed (e.g. the runtime couldn't load): reject with a RunnerError (workerRequest.js), whose
//   message is written for the learner; any other rejection is shown as RUNNER_CRASHED_MESSAGE.
import { createJavaScriptRunner } from './javascriptRunner';
import { createPythonRunner } from './pythonRunner';
import { createSqlRunner } from './sqlRunner';

const RUNNER_FACTORIES = {
  javascript: createJavaScriptRunner,
  python: createPythonRunner,
  sql: createSqlRunner,
};

const runnerCache = new Map();

// Returns the runner for an id, or null if code in that language can't run in the browser yet.
export function getRunner(runnerId) {
  if (!runnerId || !RUNNER_FACTORIES[runnerId]) return null;
  if (!runnerCache.has(runnerId)) runnerCache.set(runnerId, RUNNER_FACTORIES[runnerId]());
  return runnerCache.get(runnerId);
}

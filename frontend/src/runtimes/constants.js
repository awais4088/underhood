// How long a single test run may take before the worker is stopped.
export const RUN_TIMEOUT_MS = 5000;

// How long loading a runtime (e.g. downloading Pyodide) may take.
export const RUNTIME_LOAD_TIMEOUT_MS = 60000;

// Pyodide (CPython compiled to WebAssembly) is loaded from the jsDelivr CDN. The URL is sent to the
// worker in its load message, so this is the only place it is written.
export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

// Shown when a test run is stopped by RUN_TIMEOUT_MS.
export const RUN_TIMEOUT_MESSAGE = `Stopped after ${RUN_TIMEOUT_MS / 1000}s. Check for an infinite loop or very slow code.`;

// SQL runs start a fresh PostgreSQL database each time, so they get longer than a function's tests.
export const SQL_RUN_TIMEOUT_MS = 20000;
export const SQL_RUN_TIMEOUT_MESSAGE = `Stopped after ${SQL_RUN_TIMEOUT_MS / 1000}s. Check for a query that never ends (e.g. a recursive CTE without a stop condition).`;

// Shown when a runtime can't be downloaded or started.
export const runtimeLoadErrorMessage = (runtimeName) =>
  `Couldn't load ${runtimeName} to run your code. Check your internet connection, then run the tests again.`;

// Shown when the runner itself stops unexpectedly (not a problem with the learner's code).
export const RUNNER_CRASHED_MESSAGE = 'The tests stopped unexpectedly. Run them again.';

// Shown when a challenge's own setup (its sample tables) fails: the challenge is broken, not the learner's SQL.
export const CHALLENGE_SETUP_FAILED_MESSAGE =
  "This challenge's sample data couldn't be set up, so it can't run. Start a new challenge.";

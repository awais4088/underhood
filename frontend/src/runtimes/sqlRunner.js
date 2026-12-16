import {
  RUNTIME_LOAD_TIMEOUT_MS,
  runtimeLoadErrorMessage,
  SQL_RUN_TIMEOUT_MESSAGE,
  SQL_RUN_TIMEOUT_MS,
} from './constants';
import { RunnerError, WorkerTimeoutError, workerRequest } from './workerRequest';

const LOAD_ERROR_MESSAGE = runtimeLoadErrorMessage('PostgreSQL');

// Runs SQL challenges with PGlite in a module worker. Starting PostgreSQL is slow the first time, so the
// worker is kept between runs (each run still uses a fresh database); it is replaced after a failed load
// or a run timeout (e.g. a recursive query that never ends).
export function createSqlRunner() {
  let worker = null;
  let readyPromise = null;

  function startWorker() {
    worker = new Worker(new URL('./sql.worker.js', import.meta.url), { type: 'module' });
    readyPromise = workerRequest(worker, { type: 'load' }, RUNTIME_LOAD_TIMEOUT_MS).then(
      (reply) => {
        if (reply.error) throw new RunnerError(LOAD_ERROR_MESSAGE, reply.error);
      },
      (error) => {
        throw new RunnerError(LOAD_ERROR_MESSAGE, error?.message);
      },
    );
    readyPromise.catch(stopWorker); // a failed load is retried with a new worker on the next run
  }

  function stopWorker() {
    worker?.terminate();
    worker = null;
    readyPromise = null;
  }

  return {
    async run({ code, setup, tests, ordered, onStatus }) {
      if (!worker) {
        onStatus?.('Starting PostgreSQL in your browser (first run only)…');
        startWorker();
      }
      await readyPromise;
      onStatus?.('Running your query against each test…');
      try {
        const reply = await workerRequest(
          worker,
          { type: 'run', code, setup, tests, ordered },
          SQL_RUN_TIMEOUT_MS,
        );
        return { results: reply.results, stdout: '', error: reply.error };
      } catch (error) {
        stopWorker();
        if (error instanceof WorkerTimeoutError)
          return { results: [], stdout: '', error: SQL_RUN_TIMEOUT_MESSAGE };
        throw error;
      }
    },
  };
}

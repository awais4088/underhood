import {
  PYODIDE_INDEX_URL,
  RUN_TIMEOUT_MESSAGE,
  RUN_TIMEOUT_MS,
  RUNTIME_LOAD_TIMEOUT_MS,
  runtimeLoadErrorMessage,
} from './constants';
import { RunnerError, WorkerTimeoutError, workerRequest } from './workerRequest';

const LOAD_ERROR_MESSAGE = runtimeLoadErrorMessage('Python');

// Runs Python with Pyodide in a worker. Loading Pyodide is slow, so the worker is kept
// between runs; it is replaced after a failed load or a run timeout (e.g. an infinite loop).
export function createPythonRunner() {
  let worker = null;
  let readyPromise = null;

  function startWorker() {
    worker = new Worker(new URL('./python.worker.js', import.meta.url));
    readyPromise = workerRequest(
      worker,
      { type: 'load', indexURL: PYODIDE_INDEX_URL },
      RUNTIME_LOAD_TIMEOUT_MS,
    ).then(
      (reply) => {
        if (reply.error) throw new RunnerError(LOAD_ERROR_MESSAGE, reply.error);
      },
      (error) => {
        throw new RunnerError(LOAD_ERROR_MESSAGE, error?.message);
      },
    );
    // A failed load is retried with a new worker on the next run.
    readyPromise.catch(stopWorker);
  }

  function stopWorker() {
    worker?.terminate();
    worker = null;
    readyPromise = null;
  }

  return {
    async run({ code, functionName, tests, onStatus }) {
      if (!worker) {
        onStatus?.('Loading the Python runtime (first run only)…');
        startWorker();
      }
      await readyPromise;
      onStatus?.('Running tests…');
      try {
        const reply = await workerRequest(worker, { type: 'run', code, functionName, tests }, RUN_TIMEOUT_MS);
        return { results: reply.results, stdout: reply.stdout, error: reply.error };
      } catch (error) {
        stopWorker();
        if (error instanceof WorkerTimeoutError)
          return { results: [], stdout: '', error: RUN_TIMEOUT_MESSAGE };
        throw error;
      }
    },
  };
}

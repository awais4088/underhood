import { RUN_TIMEOUT_MESSAGE, RUN_TIMEOUT_MS } from './constants';
import { WorkerTimeoutError, workerRequest } from './workerRequest';

// Runs JavaScript in a fresh module worker each time, so a run can't affect the next one.
export function createJavaScriptRunner() {
  return {
    async run({ code, functionName, tests }) {
      const worker = new Worker(new URL('./javascript.worker.js', import.meta.url), { type: 'module' });
      try {
        const reply = await workerRequest(worker, { type: 'run', code, functionName, tests }, RUN_TIMEOUT_MS);
        return { results: reply.results, stdout: reply.stdout, error: reply.error };
      } catch (error) {
        if (error instanceof WorkerTimeoutError)
          return { results: [], stdout: '', error: RUN_TIMEOUT_MESSAGE };
        throw error;
      } finally {
        worker.terminate();
      }
    },
  };
}

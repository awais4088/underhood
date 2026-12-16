// Sends one message to a worker and waits for the reply carrying the same request id, or times out.
// Ids are random UUIDs, and replies without the expected id are ignored.

// crypto.randomUUID only exists in secure contexts (https, localhost); getRandomValues works everywhere.
const newRequestId = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16)).join('-');

export class WorkerTimeoutError extends Error {
  constructor(milliseconds) {
    super(`The worker didn't reply within ${milliseconds / 1000}s.`);
    this.name = 'WorkerTimeoutError';
  }
}

export function workerRequest(worker, message, timeoutMs) {
  const requestId = newRequestId();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new WorkerTimeoutError(timeoutMs));
    }, timeoutMs);

    function handleMessage(event) {
      if (event.data?.requestId !== requestId) return;
      cleanup();
      resolve(event.data);
    }
    function handleError(event) {
      cleanup();
      reject(new Error(event.message || 'The code runner crashed.'));
    }
    function cleanup() {
      clearTimeout(timer);
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    }

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ ...message, requestId });
  });
}

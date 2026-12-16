// Runs user JavaScript and the challenge tests. Runs inside a Web Worker, away from the page.
import { CAPTURED_CONSOLE_METHODS, formatConsoleLine, isDeepEqual, toJsonValue } from './javascriptValues';

const output = [];
// Captured before any user code runs, so the code can't replace how results are sent back.
const sendReply = self.postMessage.bind(self);

for (const method of CAPTURED_CONSOLE_METHODS) {
  console[method] = (...values) => output.push(formatConsoleLine(values));
}

async function runTests({ code, functionName, tests }) {
  let userFunction;
  try {
    // Running the learner's code is the purpose of this worker.
    userFunction = new Function(
      `${code}\n;return typeof ${functionName} === 'function' ? ${functionName} : undefined;`,
    )();
  } catch (error) {
    return { results: [], error: `${error.name}: ${error.message}` };
  }
  if (typeof userFunction !== 'function') {
    return { results: [], error: `Function '${functionName}' is not defined.` };
  }

  const results = [];
  for (const test of tests) {
    try {
      const returned = await userFunction(...structuredClone(test.args));
      const actual = toJsonValue(returned);
      results.push({
        passed: isDeepEqual(actual, test.expected),
        actual,
        expected: test.expected,
        error: null,
      });
    } catch (error) {
      results.push({
        passed: false,
        actual: null,
        expected: test.expected,
        error: `${error.name}: ${error.message}`,
      });
    }
  }
  return { results, error: null };
}

self.addEventListener('message', async (event) => {
  const { requestId, type } = event.data;
  if (type !== 'run') return;
  output.length = 0;
  const { results, error } = await runTests(event.data);
  sendReply({ requestId, results, error, stdout: output.join('\n') });
});

/* global loadPyodide */
// Classic worker: loads Pyodide from the CDN (the URL comes in the load message, from
// runtimes/constants.js), then runs user Python and the challenge tests.

// Runs every test in Python and returns the results as a JSON string.
// Return values go through a JSON round trip (tuples become lists), like in the JavaScript runner, and
// are compared with __values_equal: 1 == 1.0 like in JSON, but True != 1 and None only equals None.
const TEST_HARNESS = `
import json

def __values_equal(actual, expected):
    if isinstance(actual, bool) or isinstance(expected, bool):
        return type(actual) is type(expected) and actual == expected
    if actual is None or expected is None:
        return actual is expected
    if isinstance(actual, (int, float)) and isinstance(expected, (int, float)):
        return actual == expected
    if isinstance(actual, list) and isinstance(expected, list):
        return len(actual) == len(expected) and all(map(__values_equal, actual, expected))
    if isinstance(actual, dict) and isinstance(expected, dict):
        return actual.keys() == expected.keys() and all(
            __values_equal(actual[key], expected[key]) for key in actual
        )
    return type(actual) is type(expected) and actual == expected

def __run_tests(namespace, function_name, tests_json):
    function = namespace.get(function_name)
    if not callable(function):
        raise NameError(f"Function '{function_name}' is not defined.")
    results = []
    for test in json.loads(tests_json):
        try:
            returned = function(*test["args"])
            try:
                actual = json.loads(json.dumps(returned))
            except (TypeError, ValueError):
                raise TypeError(f"Return value is not JSON-serializable: {returned!r}")
            passed = __values_equal(actual, test["expected"])
            results.append({"passed": passed, "actual": actual, "expected": test["expected"], "error": None})
        except Exception as error:
            results.append({"passed": False, "actual": None, "expected": test["expected"],
                            "error": f"{type(error).__name__}: {error}"})
    return json.dumps(results)
`;

let pyodide = null;
const output = [];

async function load({ indexURL }) {
  importScripts(`${indexURL}pyodide.js`);
  pyodide = await loadPyodide({ indexURL });
  pyodide.setStdout({ batched: (line) => output.push(line) });
  pyodide.setStderr({ batched: (line) => output.push(line) });
  pyodide.runPython(TEST_HARNESS);
}

// Frees a Python object handed to JavaScript. Python str/int/bool/None arrive as JS values and
// need nothing; everything else is a PyProxy that leaks memory unless destroyed.
function destroyProxy(value) {
  if (value instanceof pyodide.ffi.PyProxy) value.destroy();
}

function run({ code, functionName, tests }) {
  const dictType = pyodide.globals.get('dict');
  const namespace = dictType();
  const runTests = pyodide.globals.get('__run_tests');
  let resultsJson;
  try {
    pyodide.runPython(code, { globals: namespace });
    resultsJson = runTests(namespace, functionName, JSON.stringify(tests));
    return { results: JSON.parse(resultsJson), error: null };
  } catch (error) {
    // Python tracebacks are long; the last lines hold the actual error.
    const lines = String(error.message).trim().split('\n');
    return { results: [], error: lines.slice(-3).join('\n') };
  } finally {
    [resultsJson, runTests, namespace, dictType].forEach(destroyProxy);
  }
}

self.addEventListener('message', async (event) => {
  const { requestId, type } = event.data;
  try {
    if (type === 'load') {
      await load(event.data);
      self.postMessage({ requestId, error: null });
    } else if (type === 'run') {
      output.length = 0;
      const { results, error } = run(event.data);
      self.postMessage({ requestId, results, error, stdout: output.join('\n') });
    }
  } catch (error) {
    self.postMessage({ requestId, results: [], error: String(error?.message ?? error), stdout: '' });
  }
});

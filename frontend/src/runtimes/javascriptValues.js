// Pure helpers of the JavaScript runner: comparing results and formatting console output.
// Kept free of worker globals so they can be unit tested.

// Deep equality for JSON values (null, booleans, numbers, strings, arrays, plain objects).
export function isDeepEqual(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (typeof actual !== 'object' || typeof expected !== 'object' || actual === null || expected === null) {
    return false;
  }
  if (Array.isArray(actual) !== Array.isArray(expected)) return false;
  const actualKeys = Object.keys(actual);
  const expectedKeys = Object.keys(expected);
  if (actualKeys.length !== expectedKeys.length) return false;
  return expectedKeys.every((key) => Object.hasOwn(actual, key) && isDeepEqual(actual[key], expected[key]));
}

// JSON round trip, so the value shown and compared is what JSON can represent (undefined -> null).
export function toJsonValue(value) {
  return value === undefined ? null : JSON.parse(JSON.stringify(value));
}

// Text for one value nested inside another: JSON-like, but also shows what JSON can't
// (undefined, functions, symbols, bigints, Maps, Sets, errors, circular references).
function describe(value, ancestors) {
  switch (typeof value) {
    case 'string':
      return JSON.stringify(value);
    case 'undefined':
      return 'undefined';
    case 'bigint':
      return `${value}n`;
    case 'symbol':
      return value.toString();
    case 'function':
      return value.name ? `[Function: ${value.name}]` : '[Function (anonymous)]';
    case 'number':
      return Object.is(value, -0) ? '-0' : String(value);
    case 'boolean':
      return String(value);
  }
  if (value === null) return 'null';
  if (ancestors.includes(value)) return '[Circular]';
  const nested = [...ancestors, value];
  const describeNested = (item) => describe(item, nested);

  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  if (value instanceof Map) {
    const entries = [...value].map(([key, item]) => `${describeNested(key)} => ${describeNested(item)}`);
    return `Map(${value.size}) {${entries.join(', ')}}`;
  }
  if (value instanceof Set) return `Set(${value.size}) {${[...value].map(describeNested).join(', ')}}`;
  if (Array.isArray(value)) return `[${value.map(describeNested).join(',')}]`;
  const entries = Object.entries(value).map(
    ([key, item]) => `${JSON.stringify(key)}:${describeNested(item)}`,
  );
  return `{${entries.join(',')}}`;
}

// Text for one console argument. Strings print as they are, like in a browser console.
export function formatConsoleValue(value) {
  if (typeof value === 'string') return value;
  try {
    return describe(value, []);
  } catch {
    return String(value); // e.g. a getter that throws
  }
}

// One console line: the arguments formatted and separated by spaces.
export const formatConsoleLine = (values) => values.map(formatConsoleValue).join(' ');

// Console methods whose output is captured. table and dir print their data as a value.
export const CAPTURED_CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug', 'table', 'dir'];

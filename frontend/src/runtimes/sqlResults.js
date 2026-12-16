// Pure helpers of the SQL runner: turning PGlite results into plain rows and comparing them with a test's
// expected rows. Kept free of worker globals so they can be unit tested.

// PostgreSQL type ids whose values are kept as PostgreSQL prints them ('2024-01-05', '2024-01-05 10:00:00'),
// so they compare with the 'YYYY-MM-DD' / 'YYYY-MM-DD HH:MM:SS' strings challenges use.
// date, time, timestamp, timestamptz, interval, timetz:
export const TEXT_RESULT_TYPE_IDS = [1082, 1083, 1114, 1184, 1186, 1266];

const NUMERIC_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
// Significant digits kept when comparing numbers, so 0.1 + 0.2 equals 0.3 and 12.50 equals 12.5.
const NUMBER_PRECISION = 12;

// A result value as plain JSON: bigints become numbers (or text when too large), dates ISO text.
export function toPlainValue(value) {
  if (value === undefined) return null;
  if (typeof value === 'bigint') {
    return Number.isSafeInteger(Number(value)) ? Number(value) : value.toString();
  }
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array)
    return `\\x${[...value].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  return value;
}

// The comparable form of one cell: numbers and numeric text become one number type, text is kept, and
// objects/arrays (json columns) compare by their JSON text.
export function canonicalCell(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number(value.toPrecision(NUMBER_PRECISION));
  if (typeof value === 'string' && NUMERIC_TEXT.test(value.trim())) {
    return Number(Number(value.trim()).toPrecision(NUMBER_PRECISION));
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return value;
}

const rowKey = (row) => JSON.stringify(row.map(canonicalCell));

// Whether a result matches a test. `actual` is { columns, rows } from the database; `test` has
// expected_columns and expected_rows. Rows are compared in order only when `ordered`; column names are
// not compared (any alias works), only the number of columns.
// Returns { passed, reason } where `reason` explains a failure in a few words.
export function compareQueryResult(actual, test, ordered) {
  const expectedRows = test.expected_rows;
  const expectedWidth = test.expected_columns?.length || expectedRows[0]?.length;
  if (expectedWidth !== undefined && actual.columns.length !== expectedWidth) {
    return { passed: false, reason: `Expected ${expectedWidth} columns, got ${actual.columns.length}.` };
  }
  if (actual.rows.length !== expectedRows.length) {
    return { passed: false, reason: `Expected ${expectedRows.length} rows, got ${actual.rows.length}.` };
  }
  const actualKeys = actual.rows.map(rowKey);
  const expectedKeys = expectedRows.map(rowKey);
  if (actualKeys.every((key, index) => key === expectedKeys[index])) return { passed: true, reason: null };
  const sameRows = actualKeys.toSorted().every((key, index) => key === expectedKeys.toSorted()[index]);
  if (sameRows && !ordered) return { passed: true, reason: null };
  return {
    passed: false,
    reason: sameRows ? 'The right rows, in the wrong order.' : 'Some rows or values differ.',
  };
}

// The result to check from the results of a multi-statement script: the last statement that returned
// columns (a SELECT, or ... RETURNING), else the last one.
export function lastResultWithColumns(results) {
  return results.findLast((result) => result.fields?.length > 0) ?? results.at(-1) ?? null;
}

// { columns, rows } of a PGlite result (rowMode 'array'), as plain JSON values.
export function toPlainResult(result) {
  return {
    columns: (result?.fields ?? []).map((field) => field.name),
    rows: (result?.rows ?? []).map((row) => row.map(toPlainValue)),
  };
}

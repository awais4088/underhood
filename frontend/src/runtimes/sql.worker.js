// Runs SQL challenges in a real PostgreSQL (PGlite: PostgreSQL compiled to WebAssembly) inside a module
// Web Worker. PGlite comes from the npm package and is bundled by Vite, so it works offline.
// Every run gets a fresh in-memory database: the challenge's setup runs once, then each test runs in a
// transaction that is rolled back, so tests can't affect each other.
import { PGlite } from '@electric-sql/pglite';
import { CHALLENGE_SETUP_FAILED_MESSAGE } from './constants';
import { compareQueryResult, lastResultWithColumns, TEXT_RESULT_TYPE_IDS, toPlainResult } from './sqlResults';

const keepText = (value) => value;
const QUERY_OPTIONS = {
  rowMode: 'array',
  parsers: Object.fromEntries(TEXT_RESULT_TYPE_IDS.map((typeId) => [typeId, keepText])),
};

const errorText = (error) => String(error?.message ?? error);

async function runTest(db, code, test, ordered) {
  const expected = { columns: test.expected_columns, rows: test.expected_rows };
  await db.exec('BEGIN');
  try {
    if (test.setup_sql?.trim()) await db.exec(test.setup_sql);
    let result = lastResultWithColumns(await db.exec(code, QUERY_OPTIONS));
    if (test.check_sql?.trim()) result = lastResultWithColumns(await db.exec(test.check_sql, QUERY_OPTIONS));
    const actual = toPlainResult(result);
    const { passed, reason } = compareQueryResult(actual, test, ordered);
    return { name: test.name, passed, reason, actual, expected, error: null };
  } catch (error) {
    return { name: test.name, passed: false, reason: null, actual: null, expected, error: errorText(error) };
  } finally {
    await db.exec('ROLLBACK').catch(() => {}); // nothing to roll back if the learner's SQL ended it
  }
}

async function run({ code, setup, tests, ordered }) {
  const db = await PGlite.create();
  try {
    try {
      await db.exec(setup);
    } catch (error) {
      console.warn("The challenge's setup SQL failed:", errorText(error));
      return { results: [], error: CHALLENGE_SETUP_FAILED_MESSAGE };
    }
    const results = [];
    for (const test of tests) results.push(await runTest(db, code, test, ordered));
    return { results, error: null };
  } finally {
    await db.close();
  }
}

self.addEventListener('message', async (event) => {
  const { requestId, type } = event.data;
  try {
    if (type === 'load') {
      // Starting one database downloads and compiles PostgreSQL, so later runs start quickly.
      const db = await PGlite.create();
      await db.close();
      self.postMessage({ requestId, error: null });
    } else if (type === 'run') {
      const { results, error } = await run(event.data);
      self.postMessage({ requestId, results, error, stdout: '' });
    }
  } catch (error) {
    self.postMessage({ requestId, results: [], error: errorText(error), stdout: '' });
  }
});

import { describe, expect, it } from 'vitest';
import {
  canonicalCell,
  compareQueryResult,
  lastResultWithColumns,
  toPlainResult,
  toPlainValue,
} from './sqlResults';

const test = (rows, columns = ['id', 'name']) => ({ expected_columns: columns, expected_rows: rows });
const result = (rows, columns = ['id', 'name']) => ({ columns, rows });

describe('compareQueryResult', () => {
  it('passes the same rows in any order unless order matters', () => {
    const actual = result([
      [2, 'b'],
      [1, 'a'],
    ]);
    const expected = test([
      [1, 'a'],
      [2, 'b'],
    ]);
    expect(compareQueryResult(actual, expected, false)).toEqual({ passed: true, reason: null });
    expect(compareQueryResult(actual, expected, true)).toEqual({
      passed: false,
      reason: 'The right rows, in the wrong order.',
    });
  });

  it('counts duplicate rows', () => {
    const expected = test([
      [1, 'a'],
      [1, 'a'],
    ]);
    expect(
      compareQueryResult(
        result([
          [1, 'a'],
          [2, 'b'],
        ]),
        expected,
        false,
      ).passed,
    ).toBe(false);
  });

  it('explains a wrong row or column count', () => {
    expect(compareQueryResult(result([[1, 'a']]), test([]), false).reason).toBe('Expected 0 rows, got 1.');
    expect(compareQueryResult(result([[1]], ['id']), test([[1, 'a']]), false).reason).toBe(
      'Expected 2 columns, got 1.',
    );
  });

  it('ignores column names, so any alias works', () => {
    expect(compareQueryResult(result([[1, 'a']], ['x', 'y']), test([[1, 'a']]), false).passed).toBe(true);
  });

  it('compares numbers by value, whatever their PostgreSQL type', () => {
    // numeric arrives as text, bigint as a number after toPlainValue
    expect(compareQueryResult(result([['12.50', 3]]), test([[12.5, '3']]), true).passed).toBe(true);
    expect(compareQueryResult(result([[0.1 + 0.2, 'x']]), test([[0.3, 'x']]), true).passed).toBe(true);
    expect(compareQueryResult(result([[null, 'x']]), test([[0, 'x']]), true).passed).toBe(false);
    expect(compareQueryResult(result([['a', true]]), test([['a', 'true']]), true).passed).toBe(false);
  });

  it('uses the row width when the test has no column names', () => {
    expect(compareQueryResult(result([[1]], ['n']), { expected_rows: [[1]] }, false).passed).toBe(true);
  });
});

describe('result helpers', () => {
  it('makes values plain', () => {
    expect(toPlainValue(10n)).toBe(10);
    expect(toPlainValue(2n ** 70n)).toBe('1180591620717411303424');
    expect(toPlainValue(new Date('2024-01-05T00:00:00Z'))).toBe('2024-01-05T00:00:00.000Z');
    expect(toPlainValue(undefined)).toBeNull();
    expect(canonicalCell({ a: 1 })).toBe('{"a":1}');
  });

  it('picks the last statement that returned columns', () => {
    const select = { fields: [{ name: 'n' }], rows: [[1n]] };
    const insert = { fields: [], rows: [] };
    expect(lastResultWithColumns([select, insert])).toBe(select);
    expect(lastResultWithColumns([insert])).toBe(insert);
    expect(lastResultWithColumns([])).toBeNull();
    expect(toPlainResult(select)).toEqual({ columns: ['n'], rows: [[1]] });
  });
});

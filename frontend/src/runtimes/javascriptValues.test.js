import { describe, expect, it } from 'vitest';
import { formatConsoleLine, formatConsoleValue, isDeepEqual, toJsonValue } from './javascriptValues';

describe('isDeepEqual', () => {
  it('compares JSON values deeply', () => {
    expect(isDeepEqual({ a: [1, { b: 'x' }] }, { a: [1, { b: 'x' }] })).toBe(true);
    expect(isDeepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(isDeepEqual([1, 2], { 0: 1, 1: 2 })).toBe(false);
    expect(isDeepEqual(null, {})).toBe(false);
    expect(isDeepEqual(1, '1')).toBe(false);
    expect(isDeepEqual(true, 1)).toBe(false);
  });

  it('treats 1 and 1.0 as equal (one number type in JavaScript)', () => {
    expect(isDeepEqual(1, 1.0)).toBe(true);
  });
});

describe('toJsonValue', () => {
  it('returns what JSON can represent', () => {
    expect(toJsonValue(undefined)).toBeNull();
    expect(toJsonValue({ a: undefined, b: [undefined] })).toEqual({ b: [null] });
  });
});

describe('formatConsoleValue', () => {
  it('prints strings as they are and other primitives readably', () => {
    expect(formatConsoleValue('hi')).toBe('hi');
    expect(formatConsoleValue(undefined)).toBe('undefined');
    expect(formatConsoleValue(null)).toBe('null');
    expect(formatConsoleValue(-0)).toBe('-0');
    expect(formatConsoleValue(10n)).toBe('10n');
    expect(formatConsoleValue(Symbol('id'))).toBe('Symbol(id)');
  });

  it('names functions and errors', () => {
    expect(formatConsoleValue(function add() {})).toBe('[Function: add]');
    expect(formatConsoleValue(new TypeError('bad input'))).toBe('TypeError: bad input');
  });

  it('shows Maps, Sets and nested values', () => {
    expect(formatConsoleValue(new Map([['a', 1]]))).toBe('Map(1) {"a" => 1}');
    expect(formatConsoleValue(new Set([1, 'x']))).toBe('Set(2) {1, "x"}');
    expect(formatConsoleValue({ a: [1, undefined], b: 'x' })).toBe('{"a":[1,undefined],"b":"x"}');
  });

  it('marks circular references instead of failing', () => {
    const value = { name: 'loop' };
    value.self = value;
    expect(formatConsoleValue(value)).toBe('{"name":"loop","self":[Circular]}');
  });

  it('joins console arguments with spaces', () => {
    expect(formatConsoleLine(['total:', 3, [1, 2]])).toBe('total: 3 [1,2]');
  });
});

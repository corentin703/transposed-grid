import type { Row } from './types.js';

const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

const isPlain = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return Array.isArray(value) || prototype === Object.prototype || prototype === null;
};

/**
 * Whether two values read the same: empties alike, dates by instant, arrays and plain objects by content.
 * Anything else it cannot read (class instances, Map, Set) is the same only as itself.
 */
export function sameValue(a: unknown, b: unknown, depth = 0): boolean {
  if (Object.is(a, b)) return true;
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b);
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  // The depth limit stops values that refer to themselves.
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b) || depth > 20) return false;

  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && sameValue(a[key], b[key], depth + 1))
  );
}

/** The fields to keep: those on which an item differs from the reference, and those not compared. */
export function differingFields<T extends object>(items: readonly T[], rows: readonly Row[], reference: T): Set<string> {
  const read = (item: T, field: string) => (item as Record<string, unknown>)[field];

  return new Set(
    rows
      .filter(({ dataField: field, comparable }) => {
        if (comparable === false) return true;
        const expected = read(reference, field);
        return items.some((item) => !sameValue(read(item, field), expected));
      })
      .map((row) => row.dataField),
  );
}

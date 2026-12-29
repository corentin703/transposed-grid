import type { SortOrder } from './types.js';

// numeric: "P2" comes before "P10"; base: case and accents do not separate words.
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  Number.isNaN(value) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
}

/** Positions of the items in display order. Empty values go last either way; ties keep their order. */
export function sortPositions<T extends object>(items: readonly T[], dataField: string, order: SortOrder): number[] {
  const values = items.map((item) => (item as Record<string, unknown>)[dataField]);
  const direction = order === 'asc' ? 1 : -1;

  return Array.from(values.keys()).sort((first, second) => {
    const [a, b] = [values[first], values[second]];
    const [emptyA, emptyB] = [isEmpty(a), isEmpty(b)];
    if (emptyA || emptyB) return Number(emptyA) - Number(emptyB);
    return direction * compare(a, b);
  });
}

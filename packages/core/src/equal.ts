import type { GridWindow } from './types.js';

/** Content comparison, so that options rebuilt on every render do not notify (and loop). */
export function sameWindow<T>(a: GridWindow<T>, b: GridWindow<T>): boolean {
  return (
    a.totalWidth === b.totalWidth &&
    a.totalHeight === b.totalHeight &&
    a.headerWidth === b.headerWidth &&
    a.headerResizable === b.headerResizable &&
    a.rowCount === b.rowCount &&
    a.columnCount === b.columnCount &&
    sameList(a.rows, b.rows) &&
    sameList(a.columns, b.columns)
  );
}

function sameList<V extends object>(a: readonly V[], b: readonly V[]): boolean {
  return (
    a.length === b.length &&
    a.every((entry, index) => {
      const other = b[index] as V;
      return (Object.keys(entry) as (keyof V)[]).every((key) => Object.is(entry[key], other[key]));
    })
  );
}

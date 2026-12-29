import { readKeys, readRows } from './data.js';
import { sameWindow } from './equal.js';
import { computeWindow } from './layout.js';
import type { GridOptions, GridViewport, GridWindow, RecordKey, Row, TransposedGrid } from './types.js';

export function createTransposedGrid<T extends object>(initial: GridOptions<T>): TransposedGrid<T> {
  const listeners = new Set<() => void>();
  let options = initial;
  let keys: RecordKey[] = readKeys(initial.items, initial.primaryKey);
  let rows: readonly Row[] = readRows(initial.rows, initial.items[0]);
  let viewport: GridViewport = { scrollLeft: 0, scrollTop: 0, width: 0, height: 0 };
  let current: GridWindow<T> = computeWindow({ options, rows, keys, viewport });

  const update = () => {
    const next = computeWindow({ options, rows, keys, viewport });
    if (sameWindow(current, next)) return;
    current = next;
    listeners.forEach((listener) => listener());
  };

  return {
    setOptions(next) {
      // Validate everything before touching the state.
      const sameItems = next.items === options.items && next.primaryKey === options.primaryKey;
      const nextKeys = sameItems ? keys : readKeys(next.items, next.primaryKey);
      const nextRows = readRows(next.rows, next.items[0]);
      options = next;
      keys = nextKeys;
      rows = nextRows;
      update();
    },
    setViewport(next) {
      viewport = next;
      update();
    },
    getWindow: () => current,
    toggleGroup() {},
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

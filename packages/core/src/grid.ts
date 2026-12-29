import { readKeys, readRows } from './data.js';
import { sameWindow } from './equal.js';
import { computeWindow } from './layout.js';
import type { Group, GridOptions, GridViewport, GridWindow, RecordKey, Row, TransposedGrid } from './types.js';

export function createTransposedGrid<T extends object>(initial: GridOptions<T>): TransposedGrid<T> {
  const listeners = new Set<() => void>();
  let options = initial;
  let keys: RecordKey[] = readKeys(initial.items, initial.primaryKey);
  let rows: readonly Row[] = readRows(initial.rows, initial.items[0]);
  let viewport: GridViewport = { scrollLeft: 0, scrollTop: 0, width: 0, height: 0 };
  // A toggle holds for as long as the options keep the collapsed value it was made from.
  const toggles = new Map<string, { from: boolean; collapsed: boolean }>();
  const isCollapsed = (group: Group) => {
    const toggle = toggles.get(group.name);
    return toggle && toggle.from === group.collapsed ? toggle.collapsed : group.collapsed;
  };
  const compute = () => computeWindow({ options, rows, keys, viewport, isCollapsed });
  let current: GridWindow<T> = compute();

  const update = () => {
    const next = compute();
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
    toggleGroup(name) {
      const group = [...(options.fixedGroups ?? []), ...(options.groups ?? [])].find((candidate) => candidate.name === name);
      if (!group) return;
      const event = { group, rows: rows.filter((row) => row.group === name), collapsed: !isCollapsed(group) };
      options.onGroupToggled?.(event);
      toggles.set(name, { from: group.collapsed, collapsed: event.collapsed });
      update();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

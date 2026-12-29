import type { RecordKey, SelectionMode, SelectionState } from './types.js';

/** Selected keys are held as strings, the way items are told apart everywhere else. */
export function describeSelection<T>(
  mode: SelectionMode,
  items: readonly T[],
  keys: readonly RecordKey[],
  selected: ReadonlySet<string>,
): SelectionState<T> {
  const selectedItems = items.filter((_, at) => selected.has(String(keys[at])));
  const areAllSelected = items.length > 0 && selectedItems.length === items.length;

  return {
    mode,
    selectedItems,
    areAllSelected,
    status: areAllSelected ? 'all' : selectedItems.length > 0 ? 'some' : 'none',
  };
}

/** Keeps the keys that still exist, and no more than the mode allows. */
export function keepSelectable(
  mode: SelectionMode,
  keys: readonly RecordKey[],
  selected: ReadonlySet<string>,
): Set<string> {
  if (mode === 'none') return new Set();
  const present = keys.map(String).filter((key) => selected.has(key));
  return new Set(mode === 'single' ? present.slice(0, 1) : present);
}

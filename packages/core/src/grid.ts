import { differingFields } from './comparison.js';
import { readKeys, readRows } from './data.js';
import { createEditing } from './editing.js';
import { sameWindow } from './equal.js';
import { computeWindow, MIN_WIDTH } from './layout.js';
import { move } from './navigation.js';
import { describeSelection, keepSelectable } from './selection.js';
import { sortPositions } from './sort.js';
import type { Group, GridOptions, GridViewport, GridWindow, RecordKey, Row, SortOrder, TransposedGrid } from './types.js';

type Sort = { dataField: string; order: SortOrder };

/** The order asked by the options, and a signature telling when they ask for something else. */
function requestedSort(rows: readonly Row[]) {
  const row = rows.find((candidate) => candidate.orderedBy);
  const sort: Sort | undefined = row?.orderedBy ? { dataField: row.dataField, order: row.orderedBy } : undefined;
  return { sort, signature: sort ? `${sort.dataField}:${sort.order}` : '' };
}

export function createTransposedGrid<T extends object>(initial: GridOptions<T>): TransposedGrid<T> {
  const listeners = new Set<() => void>();
  let options = initial;
  // Own copy, matching the keys: the caller may mutate its array.
  let items: readonly T[] = [...initial.items];
  let keptRow: string | undefined;
  let keptColumn: RecordKey | undefined;
  let rowIds: string[] = [];
  let headerWidth: number | undefined;
  const columnWidths = new Map<string, number>();
  // Positions of the resized items, looked up again only when the order changes.
  let placedWidths: { keys: readonly RecordKey[]; found: (readonly [number, number])[] } | undefined;
  const widthsIn = (ordered: readonly RecordKey[]) => {
    if (placedWidths?.keys !== ordered) {
      const found: (readonly [number, number])[] = [];
      if (columnWidths.size) {
        ordered.forEach((key, at) => {
          const width = columnWidths.get(String(key));
          if (width !== undefined) found.push([at, width]);
        });
      }
      placedWidths = { keys: ordered, found };
    }
    return { header: headerWidth, columns: placedWidths.found };
  };
  let keys: RecordKey[] = readKeys(initial.items, initial.primaryKey);
  let rows: readonly Row[] = readRows(initial.rows, initial.items[0], initial.editing?.optionRowName);
  let viewport: GridViewport = { scrollLeft: 0, scrollTop: 0, width: 0, height: 0 };
  // A toggle holds for as long as the options keep the collapsed value it was made from.
  const toggles = new Map<string, { from: boolean; collapsed: boolean }>();
  const isCollapsed = (group: Group) => {
    const toggle = toggles.get(group.name);
    return toggle && toggle.from === group.collapsed ? toggle.collapsed : group.collapsed;
  };
  let userSort: { from: string; sort: Sort } | undefined;
  const currentSort = () => {
    const requested = requestedSort(rows);
    return userSort?.from === requested.signature ? userSort.sort : requested.sort;
  };
  const isSortable = (row: Row) => (options.rows ? row.allowSorting : options.allowSorting) === true;

  // Items and keys in display order, sorted again only when they or the order change.
  let view = { source: items, sort: '', items, keys };
  const sortedView = (sort: Sort | undefined) => {
    const signature = sort ? `${sort.dataField}:${sort.order}` : '';
    if (view.source !== items || view.sort !== signature) {
      const positions = sort && sortPositions(items, sort.dataField, sort.order);
      view = {
        source: items,
        sort: signature,
        items: positions ? positions.map((at) => items[at] as T) : items,
        keys: positions ? positions.map((at) => keys[at] as RecordKey) : keys,
      };
    }
    return view;
  };

  // Taken in the given order, so that sorting does not change the reference.
  const findReference = () => {
    if (!options.comparison || items.length === 0) return undefined;
    const wanted = String(options.comparison.reference);
    const at = Math.max(0, keys.findIndex((key) => String(key) === wanted));
    return { key: keys[at] as RecordKey, item: items[at] as T };
  };

  // Reading every value is only worth it when the items, the fields or the reference change.
  let differences: { items: readonly T[]; fields: string; reference: T; drafts: unknown; found: Set<string> } | undefined;
  const findDifferences = (reference: T) => {
    const fields = rows.map((row) => `${row.dataField}:${row.comparable !== false}`).join('\n');
    const drafts = editing.revision();
    if (
      differences?.items !== items ||
      differences.fields !== fields ||
      differences.reference !== reference ||
      differences.drafts !== drafts
    ) {
      const current = drafts.size ? items.map((item, at) => editing.itemOf(keys[at] as RecordKey, item)) : items;
      differences = { items, fields, reference, drafts, found: differingFields(current, rows, reference) };
    }
    return differences.found;
  };

  let selected = new Set<string>();
  const selectionMode = () => options.selection?.mode ?? 'none';
  const currentSelection = (keysOfSelected: ReadonlySet<string> = selected) =>
    describeSelection(selectionMode(), items, keys, keysOfSelected);
  const changeSelection = (next: Set<string>) => {
    if (next.size === selected.size && [...next].every((key) => selected.has(key))) return;
    const event = { ...currentSelection(next), canceled: false };
    options.selection?.onSelectionChange?.(event);
    if (event.canceled) return;
    selected = next;
    update();
  };
  const toggleSelection = (key: RecordKey, wanted = !selected.has(String(key))) => {
    const mode = selectionMode();
    if (mode === 'none' || !keys.some((candidate) => String(candidate) === String(key))) return;
    const next = new Set(mode === 'single' && wanted ? [] : selected);
    if (wanted) next.add(String(key));
    else next.delete(String(key));
    changeSelection(next);
  };

  const editing = createEditing<T>({
    options: () => options,
    rows: () => rows,
    items: () => items,
    keys: () => keys,
    displayedKeys: () => sortedView(currentSort()).keys,
    isCollapsed,
    replaceItems: (next) => {
      // Saving must not reorder the columns under the eyes of the user.
      const { keys: ordered } = sortedView(currentSort());
      const order = view.sort;
      items = next;
      const byKey = new Map(keys.map((key, at) => [key, next[at] as T]));
      view = { source: items, sort: order, items: ordered.map((key) => byKey.get(key) as T), keys: ordered };
    },
    update: () => update(),
  });

  const compute = () => {
    const mode = selectionMode();
    const selection =
      mode === 'none'
        ? undefined
        : {
            mode,
            status: currentSelection().status,
            allowSelectAll: mode === 'multiple' && (options.selection?.allowSelectAll ?? true),
            keys: selected,
            position: options.selection?.position ?? 'top',
          };
    const reference = findReference();
    const cell = editing.current();
    let differing =
      reference && options.comparison?.onlyDifferences
        ? findDifferences(editing.itemOf(reference.key, reference.item))
        : undefined;
    // The row being edited stays, even once it no longer differs.
    if (differing && cell) differing = new Set([...differing, cell.dataField]);
    const sort = currentSort();
    const { items: ordered, keys: orderedKeys } = sortedView(sort);
    return computeWindow({
      options,
      rows,
      keys: orderedKeys,
      edited: cell && {
        row: `field:${cell.dataField}`,
        column: orderedKeys.findIndex((key) => String(key) === cell.key),
      },
      column: (at) => {
        const original = ordered[at] as T;
        const key = orderedKeys[at] as RecordKey;
        return { item: editing.itemOf(key, original), original, ...editing.columnState(key) };
      },
      viewport,
      isCollapsed,
      keptRow,
      keptColumn:
        keptColumn === undefined ? undefined : orderedKeys.findIndex((key) => String(key) === String(keptColumn)),
      widths: widthsIn(orderedKeys),
      onRows: (all) => (rowIds = all.map((row) => row.id)),
      sort,
      isSortable,
      reference: reference && { key: reference.key, item: editing.itemOf(reference.key, reference.item) },
      differing,
      selection,
    });
  };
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
      const nextItems = sameItems ? items : [...next.items];
      const nextRows = readRows(next.rows, next.items[0], next.editing?.optionRowName);
      items = nextItems;
      options = next;
      keys = nextKeys;
      rows = nextRows;
      selected = keepSelectable(selectionMode(), keys, selected);
      editing.reconcile();
      if (userSort && userSort.from !== requestedSort(rows).signature) userSort = undefined;
      // Once the options disagree with what a toggle was made from, the application has taken over.
      for (const group of [...(next.fixedGroups ?? []), ...(next.groups ?? [])]) {
        if (toggles.get(group.name)?.from !== group.collapsed) toggles.delete(group.name);
      }
      update();
    },
    setViewport(next) {
      viewport = next;
      update();
    },
    getWindow: () => current,
    keepRow(id, column) {
      keptRow = id;
      keptColumn = column;
      update();
    },
    setColumnWidth(key, width) {
      const bounds = (key === undefined ? options.headerDimensions : options.defaultDimensions) ?? {};
      const within = Math.min(Math.max(width, bounds.minPixelWidth ?? MIN_WIDTH), bounds.maxPixelWidth ?? Infinity);
      if (key === undefined) headerWidth = within;
      else columnWidths.set(String(key), within);
      placedWidths = undefined;
      update();
    },
    navigate: (from, direction, page = 1) => move(rowIds, sortedView(currentSort()).keys, from, direction, page),
    toggleGroup(name) {
      const group = [...(options.fixedGroups ?? []), ...(options.groups ?? [])].find((candidate) => candidate.name === name);
      if (!group) return;
      const event = { group, rows: rows.filter((row) => row.group === name), collapsed: !isCollapsed(group) };
      options.onGroupToggled?.(event);
      toggles.set(name, { from: group.collapsed, collapsed: event.collapsed });
      update();
    },
    toggleSort(dataField) {
      const row = rows.find((candidate) => candidate.dataField === dataField);
      if (!row || !isSortable(row)) return;
      const current = currentSort();
      const order = current?.dataField === dataField && current.order === 'asc' ? 'desc' : 'asc';
      userSort = { from: requestedSort(rows).signature, sort: { dataField, order } };
      update();
    },
    getSelection: () => currentSelection(),
    toggleSelection,
    selectAll(wanted) {
      if (selectionMode() === 'multiple') changeSelection(new Set(wanted ? keys.map(String) : []));
    },
    activate(key, action, dataField) {
      const starts = (options.editing?.startEditAction ?? 'click') === action;
      if (starts && dataField !== undefined && editing.startEdit(key, dataField)) return;
      if ((options.selection?.selectAction ?? 'click') === action) toggleSelection(key);
    },
    startEdit: editing.startEdit,
    setEditValue: editing.setEditValue,
    commitEdit: editing.commitEdit,
    revertEdit: editing.revertEdit,
    undoEdit: editing.undoEdit,
    editNext: editing.editNext,
    getChanges: editing.getChanges,
    saveEdit: editing.saveEdit,
    cancelEdit: editing.cancelEdit,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

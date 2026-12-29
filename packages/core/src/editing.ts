import { arrangeRows } from './groups.js';
import type {
  CellEdit,
  EditionResult,
  EditorType,
  Group,
  GridOptions,
  RecordKey,
  Row,
} from './types.js';

type Values = Record<string, unknown>;

/** What the editing session needs from the grid. */
export interface EditingContext<T extends object> {
  options(): GridOptions<T>;
  rows(): readonly Row[];
  /** Items and keys as given. */
  items(): readonly T[];
  keys(): readonly RecordKey[];
  displayedKeys(): readonly RecordKey[];
  isCollapsed(group: Group): boolean;
  replaceItems(items: T[]): void;
  update(): void;
}

const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

const same = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (isEmpty(a) && isEmpty(b)) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime());

function typeOf(value: unknown): EditorType {
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'checkbox';
  return value instanceof Date ? 'date' : 'text';
}

const pad = (value: number) => String(value).padStart(2, '0');

function toInput(type: EditorType, value: unknown): string | boolean {
  if (type === 'checkbox') return value === true;
  if (isEmpty(value)) return '';
  if (value instanceof Date) return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  return String(value);
}

export function createEditing<T extends object>(context: EditingContext<T>) {
  // Changed fields of each item. A change replaces the object, so that renderers notice.
  let drafts = new Map<string, Values>();
  let cell: (CellEdit & { key: string; opened: unknown }) | undefined;
  let shown: CellEdit | undefined;
  let pending = false;
  const merged = new WeakMap<Values, { base: T; item: T }>();

  const settings = () => context.options().editing;
  const positionOf = (key: RecordKey) => context.keys().findIndex((candidate) => String(candidate) === String(key));
  const baseOf = (key: RecordKey) => context.items()[positionOf(key)] as Values | undefined;

  /** The item with its pending changes; the same object for as long as neither changes. */
  const itemOf = (key: RecordKey, base: T): T => {
    const draft = drafts.get(String(key));
    if (!draft) return base;
    let entry = merged.get(draft);
    if (entry?.base !== base) {
      entry = { base, item: { ...base, ...draft } };
      merged.set(draft, entry);
    }
    return entry.item;
  };

  const changes = (from: ReadonlyMap<string, Values> = drafts): EditionResult<T> => {
    const original = [...context.items()];
    const primaryKey = context.options().primaryKey;
    const updated: EditionResult<T>['updated'] = [];
    const data = original.map((base, at) => {
      const key = context.keys()[at] as RecordKey;
      const draft = from.get(String(key));
      if (!draft) return base;
      const item = { ...base, ...draft };
      updated.push({ original: base, item, itemIdx: at, primaryKey, primaryKeyValue: key, eventType: 'updating' });
      return item;
    });
    return { updated, data, original };
  };

  const announcePending = () => {
    if (pending === drafts.size > 0) return;
    pending = drafts.size > 0;
    (pending ? settings()?.onStart : settings()?.onEnd)?.(changes());
  };

  const write = (key: string, dataField: string, value: unknown) => {
    const base = baseOf(key);
    if (!base) return;
    const others = Object.entries(drafts.get(key) ?? {}).filter(([field]) => field !== dataField);
    const draft: Values = Object.fromEntries(same(value, base[dataField]) ? others : [...others, [dataField, value]]);
    drafts = new Map(drafts);
    if (Object.keys(draft).length) drafts.set(key, draft);
    else drafts.delete(key);
  };

  const valueOf = (key: string, dataField: string) => {
    const draft = drafts.get(key);
    return draft && Object.hasOwn(draft, dataField) ? draft[dataField] : baseOf(key)?.[dataField];
  };

  const canEdit = (key: RecordKey, dataField: string) => {
    const base = baseOf(key);
    const row = context.rows().find((candidate) => candidate.dataField === dataField);
    const options = settings();
    if (!base || !row || !options) return false;
    const own = options.optionRowName ? (base[options.optionRowName] as { allowUpdating?: boolean }) : undefined;
    if ((own?.allowUpdating ?? row.editing?.allowUpdating ?? options.allowUpdating) !== true) return false;

    // A text field would destroy an object: only an editor of the application can change one.
    const value = base[dataField];
    const readable = typeof value !== 'object' || value === null || value instanceof Date;
    return readable || 'editionCellTemplate' in row;
  };

  const open = (key: string, dataField: string) => {
    const base = baseOf(key) as Values;
    const sample = [base, ...(context.items() as readonly Values[])].find((item) => !isEmpty(item[dataField]));
    const type = typeOf(sample?.[dataField]);
    const value = valueOf(key, dataField);
    cell = { key, dataField, type, input: toInput(type, value), revision: (cell?.revision ?? 0) + 1, opened: value };
  };

  const close = () => {
    cell = undefined;
    context.update();
  };

  const startEdit = (key: RecordKey, dataField: string) => {
    if (cell?.key === String(key) && cell.dataField === dataField) return true;
    if (cell?.error || !canEdit(key, dataField)) return false;
    open(String(key), dataField);
    context.update();
    return true;
  };

  const commitEdit = () => {
    if (cell?.error) return false;
    close();
    return true;
  };

  /** Editable cells in reading order of a transposed grid: down an item, then the next item. */
  const editableCells = () => {
    const { groups = [], fixedGroups = [] } = context.options();
    const fields = arrangeRows(context.rows(), groups, fixedGroups)
      .filter((section) => !section.group || !context.isCollapsed(section.group))
      .flatMap((section) => section.rows.map((row) => row.dataField));
    return context.displayedKeys().flatMap((key) => fields.map((dataField) => ({ key: String(key), dataField })));
  };

  return {
    startEdit,
    commitEdit,
    itemOf,
    getChanges: () => changes(),

    /** What the window shows of an item being or having been edited. */
    columnState(key: RecordKey) {
      const draft = drafts.get(String(key));
      if (cell?.key !== String(key)) return { draft, editing: undefined };
      const { dataField, type, input, revision, error } = cell;
      if (shown?.dataField !== dataField || shown.revision !== revision || shown.error !== error) {
        shown = { dataField, type, input, revision, error };
      }
      return { draft, editing: shown };
    },
    current: () => cell,
    revision: () => drafts,

    setEditValue(value: unknown) {
      if (!cell) return;
      const { key, dataField } = cell;
      const before = valueOf(key, dataField);
      // A date input knows nothing of the time of day.
      if (value instanceof Date && before instanceof Date) {
        value = new Date(value.setHours(before.getHours(), before.getMinutes(), before.getSeconds(), 0));
      }
      write(key, dataField, value);

      const event = { ...changes(), key: context.keys()[positionOf(key)] as RecordKey, dataField, value, isValid: true };
      const validation: typeof event & { message?: string } = event;
      settings()?.onValidate?.(validation);
      cell = { ...cell, error: validation.isValid ? undefined : (validation.message ?? 'Invalid value') };
      announcePending();
      context.update();
    },

    revertEdit() {
      if (!cell) return;
      write(cell.key, cell.dataField, cell.opened);
      announcePending();
      close();
    },

    undoEdit() {
      if (!cell) return;
      const value = baseOf(cell.key)?.[cell.dataField];
      write(cell.key, cell.dataField, value);
      cell = { ...cell, input: toInput(cell.type, value), revision: cell.revision + 1, error: undefined };
      announcePending();
      context.update();
    },

    editNext(step: 1 | -1 = 1) {
      if (!cell || cell.error) return false;
      const cells = editableCells();
      const { key, dataField } = cell;
      let at = cells.findIndex((entry) => entry.key === key && entry.dataField === dataField);
      if (at === -1) return false;
      for (at += step; cells[at]; at += step) {
        const next = cells[at] as (typeof cells)[number];
        if (startEdit(next.key, next.dataField)) return true;
      }
      close();
      return false;
    },

    saveEdit() {
      if (cell?.error) return false;
      cell = undefined;
      if (drafts.size) {
        const result = changes();
        const { updated, data, original } = result;
        // The saved values are the current ones until the application gives new items.
        context.replaceItems(data);
        drafts = new Map();
        settings()?.onSave?.({ updated, data, original });
        announcePending();
      }
      context.update();
      return true;
    },

    cancelEdit() {
      const event = { ...changes(), cancelEdit: true };
      settings()?.onCancel?.(event);
      if (!event.cancelEdit) return;
      drafts = new Map();
      cell = undefined;
      announcePending();
      context.update();
    },

    /** After new options: pending changes follow the items that are still there. */
    reconcile() {
      const next = new Map<string, Values>();
      for (const [key, draft] of drafts) {
        const base = baseOf(key);
        if (!base) continue;
        const entries = Object.entries(draft).filter(([field, value]) => !same(value, base[field]));
        if (entries.length === Object.keys(draft).length) next.set(key, draft);
        else if (entries.length) next.set(key, Object.fromEntries(entries));
      }
      drafts = next;
      if (cell && !baseOf(cell.key)) cell = undefined;
      announcePending();
    },
  };
}

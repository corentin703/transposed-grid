export type RecordKey = string | number;

export interface RowDimensionSettings {
  minPixelHeight?: number;
  maxPixelHeight?: number;
  pixelHeight?: number;
}

export interface ColumnDimensionSettings {
  allowResize?: boolean;
  minPixelWidth?: number;
  maxPixelWidth?: number;
  initialPixelWidth?: number;
}

export type DimensionSettings = ColumnDimensionSettings & RowDimensionSettings;

export type SortOrder = 'asc' | 'desc';

export type StartEditAction = 'click' | 'doubleClick';
export type EditorType = 'text' | 'number' | 'checkbox' | 'date';

export interface EditEvent<T = Record<string, unknown>> {
  original: T;
  item: T;
  /** Position in the given items. */
  itemIdx: number;
  primaryKey: string;
  primaryKeyValue: RecordKey;
  eventType: 'updating';
}

export interface EditionResult<T = Record<string, unknown>> {
  updated: EditEvent<T>[];
  /** Every item, pending changes included. */
  data: T[];
  original: T[];
}

export type EditionValidationEvent<T = Record<string, unknown>> = EditionResult<T> & {
  key: RecordKey;
  dataField: string;
  value: unknown;
  /** Set to false to refuse the value, with an optional message. */
  isValid: boolean;
  message?: string;
};

export type EditionCancelEvent<T = Record<string, unknown>> = EditionResult<T> & {
  /** Set to false to keep the pending changes. */
  cancelEdit: boolean;
};

export interface EditingOptions<T = Record<string, unknown>> {
  allowUpdating?: boolean;
  /** A click by default. */
  startEditAction?: StartEditAction;
  /** Item property holding its own `{ allowUpdating }`. */
  optionRowName?: string;
  onValidate?: (event: EditionValidationEvent<T>) => void;
  /** Called when a first change is pending. */
  onStart?: (result: EditionResult<T>) => void;
  /** Called when no change is pending any more. */
  onEnd?: (result: EditionResult<T>) => void;
  onSave?: (result: EditionResult<T>) => void;
  onCancel?: (event: EditionCancelEvent<T>) => void;
  /** Captions of the buttons a renderer adds. */
  texts?: { save?: string; cancel?: string };
}

/** The open editor. A new object each time what it shows must change. */
export interface CellEdit {
  dataField: string;
  type: EditorType;
  /** What the editor holds when opened. */
  input: string | boolean;
  /** Bumped when the editor must be filled again. */
  revision: number;
  error?: string;
}

export interface Row {
  /** Overrides the editing rights of the grid. */
  editing?: { allowUpdating?: boolean };
  dataField: string;
  /** With explicit rows, only those saying so can be sorted. */
  allowSorting?: boolean;
  /** `false` for identity fields: a comparison never marks nor hides them. */
  comparable?: boolean;
  /** Order applied until the user chooses another one. */
  orderedBy?: SortOrder;
  caption?: string;
  group?: string;
  visible?: boolean;
  dimensions?: RowDimensionSettings;
}

export interface Group {
  name: string;
  caption?: string;
  collapsed: boolean;
}

export interface GroupToggledEvent {
  group: Group;
  rows: Row[];
  /** A listener may change it to accept or refuse the toggle. */
  collapsed: boolean;
}

export type SelectionMode = 'none' | 'single' | 'multiple';
export type SelectAction = 'checkboxOnly' | 'click' | 'doubleClick';
export type SelectionStatus = 'all' | 'some' | 'none';

export interface SelectionState<T = Record<string, unknown>> {
  mode: SelectionMode;
  /** In the order the items were given. */
  selectedItems: T[];
  areAllSelected: boolean;
  status: SelectionStatus;
}

export type SelectionEvent<T = Record<string, unknown>> = SelectionState<T> & {
  /** Set it to refuse the change. */
  canceled?: boolean;
};

export type SelectionPosition = 'top' | 'bottom' | 'both';

export interface SelectionOptions<T = Record<string, unknown>> {
  mode?: SelectionMode;
  /** In multiple mode; true by default. */
  allowSelectAll?: boolean;
  /** What selects an item besides its checkbox; a click by default. */
  selectAction?: SelectAction;
  onSelectionChange?: (event: SelectionEvent<T>) => void;
  /** Where the row of checkboxes stays; on top by default. */
  position?: SelectionPosition;
}

export interface ComparisonOptions {
  /** Key of the item the others are compared to; the first one when absent or unknown. */
  reference?: RecordKey;
  /** Hides the fields on which every item matches the reference. */
  onlyDifferences?: boolean;
}

export interface GridOptions<T extends object = Record<string, unknown>> {
  /** Field definitions; inferred from the first item when absent. */
  rows?: readonly Row[];
  items: readonly T[];
  /** Name of the item property that identifies an item. */
  primaryKey: keyof T & string;
  groups?: readonly Group[];
  fixedGroups?: readonly Group[];
  /** For inferred rows: whether they can be sorted. */
  allowSorting?: boolean;
  editing?: EditingOptions<T>;
  /** Adds a row of checkboxes on top. */
  selection?: SelectionOptions<T>;
  /** Marks what differs from a reference item. */
  comparison?: ComparisonOptions;
  defaultDimensions?: DimensionSettings;
  headerDimensions?: DimensionSettings;
  onGroupToggled?: (event: GroupToggledEvent) => void;
}

export interface GridViewport {
  scrollLeft: number;
  scrollTop: number;
  width: number;
  height: number;
}

interface RowBox {
  /** Unique among field and group rows. */
  id: string;
  caption: string;
  top: number;
  height: number;
  /** Position among all rows, rendered or not. */
  index: number;
  pinned: boolean;
  /** Set on the group header kept in sight: where it sticks, from the top. */
  stuckAt?: number;
}

export interface FieldWindowRow extends RowBox {
  kind: 'field';
  dataField: string;
  group?: undefined;
  collapsed?: undefined;
  sortable: boolean;
  /** Set on the row the items are ordered by. */
  sort?: SortOrder;
  comparable: boolean;
  /** Set while comparing. */
  referenceKey?: RecordKey;
  referenceItem?: object;
}

/** The checkboxes, pinned above every field. */
export interface SelectionWindowRow extends RowBox {
  kind: 'selection';
  dataField?: undefined;
  group?: undefined;
  collapsed?: undefined;
  sortable?: undefined;
  sort?: undefined;
  comparable?: undefined;
  referenceKey?: undefined;
  referenceItem?: undefined;
  mode: SelectionMode;
  status: SelectionStatus;
  allowSelectAll: boolean;
  edge: 'top' | 'bottom';
}

export interface GroupWindowRow extends RowBox {
  kind: 'group';
  dataField?: undefined;
  group: string;
  collapsed: boolean;
  sortable?: undefined;
  sort?: undefined;
  comparable?: undefined;
  referenceKey?: undefined;
  referenceItem?: undefined;
}

/** Narrow on `kind` to read `dataField` or `group`. */
export type WindowRow = FieldWindowRow | GroupWindowRow | SelectionWindowRow;

export interface WindowColumn<T> {
  key: RecordKey;
  item: T;
  /** Offset from the left of the canvas, header included. */
  left: number;
  width: number;
  index: number;
  /** The item as given, without pending changes. */
  original: T;
  /** Pending changes of this item. */
  draft?: Readonly<Record<string, unknown>>;
  /** Set on the item being edited. */
  editing?: CellEdit;
  resizable: boolean;
  /** Absent without selection. */
  selected?: boolean;
}

export interface GridWindow<T> {
  rows: WindowRow[];
  columns: WindowColumn<T>[];
  totalWidth: number;
  totalHeight: number;
  headerWidth: number;
  headerResizable: boolean;
  rowCount: number;
  columnCount: number;
}

/** A cell by its row and item; no `column` for the row header. */
export interface CellPosition {
  row: string;
  column?: RecordKey;
}

export type GridMove = 'left' | 'right' | 'up' | 'down' | 'home' | 'end' | 'first' | 'last' | 'pageUp' | 'pageDown';

export interface TransposedGrid<T extends object> {
  /** Where a move leads from a cell, rendered or not. `page` is the number of rows of a page. */
  navigate(from: CellPosition, move: GridMove, page?: number): CellPosition | undefined;
  setOptions(options: GridOptions<T>): void;
  setViewport(viewport: GridViewport): void;
  /** Same reference for as long as nothing visible changes. */
  getWindow(): GridWindow<T>;
  /** Gives a column (the row headers without a key) another width, within its bounds. */
  setColumnWidth(key: RecordKey | undefined, width: number): void;
  /** Keeps a row (and an item) rendered wherever the scroll is, so that the focus it holds survives. */
  keepRow(id: string | undefined, column?: RecordKey): void;
  toggleGroup(name: string): void;
  /** Orders the items by a field: ascending first, then alternating. */
  toggleSort(dataField: string): void;
  getSelection(): SelectionState<T>;
  /** Selects or deselects an item; the opposite of its current state when not told which. */
  toggleSelection(key: RecordKey, selected?: boolean): void;
  selectAll(selected: boolean): void;
  /** A click or double click on an item: edits the cell, or selects the item, as the options say. */
  activate(key: RecordKey, action: 'click' | 'doubleClick', dataField?: string): void;
  /** False when the cell cannot be edited, or the current value is refused. */
  startEdit(key: RecordKey, dataField: string): boolean;
  setEditValue(value: unknown): void;
  /** Closes the editor, keeping the change. False when the value is refused. */
  commitEdit(): boolean;
  /** Closes the editor and gives back the value found when it opened. */
  revertEdit(): void;
  /** Puts the original value back in the open editor. */
  undoEdit(): void;
  /** Edits the next (or previous) editable cell: down the fields, then the next item. False at the end. */
  editNext(step?: 1 | -1): boolean;
  getChanges(): EditionResult<T>;
  saveEdit(): boolean;
  cancelEdit(): void;
  subscribe(listener: () => void): () => void;
}

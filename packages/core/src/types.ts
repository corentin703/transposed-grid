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

export interface Row {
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
export type WindowRow = FieldWindowRow | GroupWindowRow;

export interface WindowColumn<T> {
  key: RecordKey;
  item: T;
  /** Offset from the left of the canvas, header included. */
  left: number;
  width: number;
  index: number;
}

export interface GridWindow<T> {
  rows: WindowRow[];
  columns: WindowColumn<T>[];
  totalWidth: number;
  totalHeight: number;
  headerWidth: number;
  rowCount: number;
  columnCount: number;
}

export interface TransposedGrid<T extends object> {
  setOptions(options: GridOptions<T>): void;
  setViewport(viewport: GridViewport): void;
  /** Same reference for as long as nothing visible changes. */
  getWindow(): GridWindow<T>;
  /** Keeps a row rendered wherever the scroll is, so that the focus it holds survives. */
  keepRow(id: string | undefined): void;
  toggleGroup(name: string): void;
  /** Orders the items by a field: ascending first, then alternating. */
  toggleSort(dataField: string): void;
  subscribe(listener: () => void): () => void;
}

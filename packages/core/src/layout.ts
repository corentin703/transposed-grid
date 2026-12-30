import type {
  GridOptions,
  GridViewport,
  GridWindow,
  RecordKey,
  Row,
  SortOrder,
  Group,
  SelectionPosition,
  SelectionWindowRow,
  WindowColumn,
  WindowRow,
} from './types.js';
import { arrangeRows } from './groups.js';

export const DEFAULT_COLUMN_WIDTH = 150;
export const DEFAULT_ROW_HEIGHT = 32;
export const DEFAULT_HEADER_WIDTH = 200;
export const OVERSCAN = 3;
export const MIN_WIDTH = 40;

export interface LayoutInput<T extends object> {
  options: GridOptions<T>;
  rows: readonly Row[];
  keys: readonly RecordKey[];
  viewport: GridViewport;
  isCollapsed: (group: Group) => boolean;
  keptRow?: string;
  keptColumn?: number;
  /** Widths chosen by the user: by position for items, plus the row headers. */
  widths?: { header?: number; columns: readonly (readonly [position: number, width: number])[] };
  /** Receives every row, rendered or not. */
  onRows?: (rows: WindowRow[]) => void;
  /** Row and position of the item being edited: rendered wherever the scroll is. */
  edited?: { row: string; column: number };
  /** The item shown at a position, with its pending changes. */
  column: (index: number) => Omit<WindowColumn<T>, 'key' | 'left' | 'width' | 'index' | 'selected' | 'resizable'>;
  sort?: { dataField: string; order: SortOrder };
  isSortable: (row: Row) => boolean;
  reference?: { key: RecordKey; item: T };
  /** Given to show only these fields. */
  differing?: ReadonlySet<string>;
  selection?: Pick<SelectionWindowRow, 'mode' | 'status' | 'allowSelectAll'> & {
    keys: ReadonlySet<string>;
    position: SelectionPosition;
  };
}

type Unplaced<R> = R extends WindowRow ? Omit<R, 'top' | 'index' | 'pinned' | 'stuckAt'> : never;
type PlacedRow = Unplaced<WindowRow>;

const clamp = (value: number, min = 0, max = Infinity) => Math.min(Math.max(value, min), max);

export function computeWindow<T extends object>(input: LayoutInput<T>): GridWindow<T> {
  const { options, rows, keys, viewport, isCollapsed, keptRow, sort, isSortable, reference, differing, selection, edited, column, keptColumn, onRows, widths } = input;
  const { defaultDimensions = {}, headerDimensions = {} } = options;
  const headerResizable = (headerDimensions.allowResize ?? defaultDimensions.allowResize) === true;
  const resizable = defaultDimensions.allowResize === true;
  const headerWidth = clamp(
    (headerResizable ? widths?.header : undefined) ?? headerDimensions.initialPixelWidth ?? DEFAULT_HEADER_WIDTH,
    headerDimensions.minPixelWidth,
    headerDimensions.maxPixelWidth,
  );
  const columnWidth = clamp(
    defaultDimensions.initialPixelWidth ?? DEFAULT_COLUMN_WIDTH,
    defaultDimensions.minPixelWidth,
    defaultDimensions.maxPixelWidth,
  );

  const heightOf = (row?: Row) => {
    const own = row?.dimensions ?? {};
    return clamp(
      own.pixelHeight ?? defaultDimensions.pixelHeight ?? DEFAULT_ROW_HEIGHT,
      own.minPixelHeight ?? defaultDimensions.minPixelHeight,
      own.maxPixelHeight ?? defaultDimensions.maxPixelHeight,
    );
  };

  const placed: PlacedRow[] = [];
  const checkboxes = (edge: 'top' | 'bottom'): PlacedRow[] => {
    if (!selection || (selection.position !== edge && selection.position !== 'both')) return [];
    const { mode, status, allowSelectAll } = selection;
    const id = edge === 'top' ? 'selection' : 'selection:bottom';
    return [{ kind: 'selection', id, edge, caption: 'Selection', height: heightOf(), mode, status, allowSelectAll }];
  };
  placed.push(...checkboxes('top'));
  const toolRows = placed.length;
  let pinnedCount = toolRows;
  for (const section of arrangeRows(rows, options.groups ?? [], options.fixedGroups ?? [])) {
    const { group } = section;
    const fields = differing ? section.rows.filter((row) => differing.has(row.dataField)) : section.rows;
    // A group none of whose fields differ has nothing to show.
    if (differing && group && fields.length === 0) continue;
    const collapsed = group !== undefined && isCollapsed(group);
    if (group) {
      placed.push({
        kind: 'group',
        id: `group:${group.name}`,
        group: group.name,
        collapsed,
        caption: group.caption ?? group.name,
        height: heightOf(),
      });
    }
    if (!collapsed) {
      for (const row of fields) {
        placed.push({
          kind: 'field',
          id: `field:${row.dataField}`,
          dataField: row.dataField,
          caption: row.caption ?? row.dataField,
          height: heightOf(row),
          sortable: isSortable(row),
          sort: sort?.dataField === row.dataField ? sort.order : undefined,
          comparable: row.comparable !== false,
          referenceKey: reference?.key,
          referenceItem: reference?.item,
        });
      }
    }
    if (section.fixed) pinnedCount = placed.length;
  }

  const bottomRows = checkboxes('bottom');
  placed.push(...bottomRows);

  // Pinned rows taking more than half of the area would leave nothing to scroll.
  const fixedHeight = placed.slice(0, pinnedCount).reduce((sum, row) => sum + row.height, 0);
  if (fixedHeight > viewport.height / 2) pinnedCount = toolRows;

  let offset = 0;
  const all: WindowRow[] = placed.map((row, index) => {
    const positioned = { ...row, top: offset, index, pinned: index < pinnedCount };
    offset += row.height;
    return positioned;
  });

  onRows?.(all);

  // Few columns differ from the common width: offsets are that width, corrected by those before.
  const own = new Map(resizable ? widths?.columns : []);
  const widthOf = (index: number) => own.get(index) ?? columnWidth;
  const offsetOf = (index: number) => {
    let total = index * columnWidth;
    for (const [at, width] of own) if (at < index) total += width - columnWidth;
    return total;
  };
  /** The first position whose offset goes past a limit. */
  const firstAfter = (past: (index: number) => boolean) => {
    let [low, high] = [0, keys.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (past(middle)) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  const dataTotal = offsetOf(keys.length);
  const totalWidth = headerWidth + dataTotal;
  const totalHeight = offset;
  const empty = { totalWidth, totalHeight, headerWidth, headerResizable, rowCount: all.length, columnCount: keys.length };
  const { width, height } = viewport;
  if (width <= 0 || height <= 0) return { rows: [], columns: [], ...empty };

  // Scroll positions are clamped: items may have shrunk since the last scroll.
  const scrollTop = clamp(viewport.scrollTop, 0, Math.max(0, totalHeight - height));
  const pinned = all.slice(0, pinnedCount);
  // The bottom row sticks on its own: it is not part of what scrolls.
  const bottom = all.slice(all.length - bottomRows.length);
  const scrolling = all.slice(pinnedCount, all.length - bottomRows.length);
  const pinnedHeight = pinned.reduce((sum, row) => sum + row.height, 0);
  const firstInView = scrolling.findIndex((row) => row.top + row.height > scrollTop + pinnedHeight);
  const firstBelow = scrolling.findIndex((row) => row.top >= scrollTop + height);
  const rowStart = Math.max(0, firstInView - OVERSCAN);
  const rowEnd = firstBelow === -1 ? scrolling.length : firstBelow + OVERSCAN;

  const dataWidth = Math.max(1, width - headerWidth);
  const scrollLeft = clamp(viewport.scrollLeft, 0, Math.max(0, dataTotal - dataWidth));
  const columnStart = Math.max(0, firstAfter((at) => offsetOf(at + 1) > scrollLeft) - OVERSCAN);
  const columnEnd = Math.min(keys.length, firstAfter((at) => offsetOf(at) >= scrollLeft + dataWidth) + OVERSCAN);

  const columns: WindowColumn<T>[] = [];
  const positions = Array.from({ length: Math.max(0, columnEnd - columnStart) }, (_, at) => columnStart + at);
  const wanted = [...new Set([edited?.column, keptColumn])]
    .filter((at): at is number => at !== undefined && at >= 0 && (at < columnStart || at >= columnEnd))
    .sort((a, b) => a - b);
  positions.unshift(...wanted.filter((at) => at < columnStart));
  positions.push(...wanted.filter((at) => at >= columnEnd));
  for (const index of positions) {
    columns.push({
      key: keys[index] as RecordKey,
      ...column(index),
      left: headerWidth + offsetOf(index),
      width: widthOf(index),
      resizable,
      index,
      selected: selection?.keys.has(String(keys[index])),
    });
  }

  const visible = scrolling.slice(rowStart, rowEnd);
  // Added at their own end of the window, so that rows stay in order.
  const outside = [...new Set([keptRow, edited?.row])]
    .map((id) => scrolling.findIndex((row) => row.id === id))
    .filter((at) => at !== -1 && (at < rowStart || at >= rowEnd))
    .sort((a, b) => a - b);
  visible.unshift(...outside.filter((at) => at < rowStart).map((at) => scrolling[at] as WindowRow));
  visible.push(...outside.filter((at) => at >= rowEnd).map((at) => scrolling[at] as WindowRow));

  // The header of the group being scrolled stays under the pinned rows, unless that leaves too little room.
  // It keeps its place among the rows: moving its element would take the focus it may hold.
  const edge = scrollTop + pinnedHeight;
  const header = scrolling.filter((row) => row.kind === 'group' && row.top < edge).at(-1);
  if (header && pinnedHeight + header.height <= height / 2) {
    const at = visible.findIndex((row) => row.index >= header.index);
    const replaced = visible[at]?.id === header.id ? 1 : 0;
    visible.splice(at === -1 ? visible.length : at, replaced, { ...header, stuckAt: pinnedHeight });
  }

  return { rows: [...pinned, ...visible, ...bottom], columns, ...empty };
}

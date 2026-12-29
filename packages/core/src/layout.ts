import type {
  GridOptions,
  GridViewport,
  GridWindow,
  RecordKey,
  Row,
  WindowColumn,
  WindowRow,
} from './types.js';

export const DEFAULT_COLUMN_WIDTH = 150;
export const DEFAULT_ROW_HEIGHT = 32;
export const DEFAULT_HEADER_WIDTH = 200;
export const OVERSCAN = 3;

export interface LayoutInput<T extends object> {
  options: GridOptions<T>;
  rows: readonly Row[];
  keys: readonly RecordKey[];
  viewport: GridViewport;
}

type PlacedRow = Omit<WindowRow, 'top' | 'index' | 'pinned'>;

const clamp = (value: number, min = 0, max = Infinity) => Math.min(Math.max(value, min), max);

export function computeWindow<T extends object>({ options, rows, keys, viewport }: LayoutInput<T>): GridWindow<T> {
  const { defaultDimensions = {}, headerDimensions = {} } = options;
  const headerWidth = clamp(
    headerDimensions.initialPixelWidth ?? DEFAULT_HEADER_WIDTH,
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

  const placed: PlacedRow[] = rows.map((row) => ({
    kind: 'field',
    id: `field:${row.dataField}`,
    dataField: row.dataField,
    caption: row.caption ?? row.dataField,
    height: heightOf(row),
  }));

  let offset = 0;
  const all: WindowRow[] = placed.map((row, index) => {
    const positioned = { ...row, top: offset, index, pinned: false };
    offset += row.height;
    return positioned;
  });

  const totalWidth = headerWidth + keys.length * columnWidth;
  const totalHeight = offset;
  const empty = { totalWidth, totalHeight, headerWidth, rowCount: all.length, columnCount: keys.length };
  const { width, height } = viewport;
  if (width <= 0 || height <= 0) return { rows: [], columns: [], ...empty };

  // Scroll positions are clamped: items may have shrunk since the last scroll.
  const scrollTop = clamp(viewport.scrollTop, 0, Math.max(0, totalHeight - height));
  const firstInView = all.findIndex((row) => row.top + row.height > scrollTop);
  const firstBelow = all.findIndex((row) => row.top >= scrollTop + height);
  const rowStart = Math.max(0, firstInView - OVERSCAN);
  const rowEnd = firstBelow === -1 ? all.length : firstBelow + OVERSCAN;

  const dataWidth = Math.max(1, width - headerWidth);
  const scrollLeft = clamp(viewport.scrollLeft, 0, Math.max(0, keys.length * columnWidth - dataWidth));
  const columnStart = Math.max(0, Math.floor(scrollLeft / columnWidth) - OVERSCAN);
  const columnEnd = Math.min(keys.length, Math.ceil((scrollLeft + dataWidth) / columnWidth) + OVERSCAN);

  const columns: WindowColumn<T>[] = [];
  for (let index = columnStart; index < columnEnd; index++) {
    columns.push({
      key: keys[index] as RecordKey,
      item: options.items[index] as T,
      left: headerWidth + index * columnWidth,
      width: columnWidth,
      index,
    });
  }

  return { rows: all.slice(rowStart, rowEnd), columns, ...empty };
}

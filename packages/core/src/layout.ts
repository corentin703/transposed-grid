import type { GridOptions, GridViewport, GridWindow, RecordKey, Row } from './types.js';

export interface LayoutInput<T extends object> {
  options: GridOptions<T>;
  rows: readonly Row[];
  keys: readonly RecordKey[];
  viewport: GridViewport;
}

export function computeWindow<T extends object>({ options, rows, keys }: LayoutInput<T>): GridWindow<T> {
  const headerWidth = 200;
  const width = 150;
  const height = 32;

  return {
    rows: rows.map((row, index) => ({
      kind: 'field',
      id: `field:${row.dataField}`,
      dataField: row.dataField,
      caption: row.caption ?? row.dataField,
      top: index * height,
      height,
      index,
      pinned: true,
    })),
    columns: keys.map((key, index) => ({
      key,
      item: options.items[index] as T,
      left: headerWidth + index * width,
      width,
      index,
    })),
    totalWidth: headerWidth + keys.length * width,
    totalHeight: rows.length * height,
    headerWidth,
    rowCount: rows.length,
    columnCount: keys.length,
  };
}

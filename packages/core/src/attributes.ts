import { sameValue } from './comparison.js';
import type { GridWindow, WindowColumn, WindowRow } from './types.js';

/** What every renderer puts on an element: ARIA, class names and the geometry virtualization needs. */
export interface ElementAttributes {
  className?: string;
  style?: Record<string, string>;
  tabIndex?: number;
  role?: string;
  [attribute: `aria-${string}` | `data-${string}`]: string | number | boolean | undefined;
}

const px = (value: number) => `${value}px`;

export function viewportAttributes<T>(window: GridWindow<T>): ElementAttributes {
  return {
    role: 'grid',
    'aria-rowcount': window.rowCount,
    'aria-colcount': window.columnCount + 1,
    tabIndex: 0,
    className: 'table_container',
    style: { overflow: 'auto', position: 'relative' },
  };
}

export function canvasAttributes<T>(window: GridWindow<T>): ElementAttributes {
  return {
    className: 'table-content-container',
    style: { position: 'relative', width: px(window.totalWidth), height: px(window.totalHeight) },
  };
}

export function rowAttributes<T>(window: GridWindow<T>, row: WindowRow): ElementAttributes {
  // Pinned rows come first and stay in the flow, which is what lets them stick.
  const style: Record<string, string> = row.pinned
    ? { position: 'sticky', top: px(row.top), zIndex: '2' }
    : { position: 'absolute', top: px(row.top), left: '0px' };

  return {
    role: 'row',
    'aria-rowindex': row.index + 1,
    className: row.kind === 'group' ? 'grid_row group' : 'grid_row',
    ...(row.kind === 'group' ? { 'data-group-name': row.group } : { 'data-data-field': row.dataField }),
    style: { ...style, width: px(window.totalWidth), height: px(row.height) },
  };
}

export function headerAttributes<T>(window: GridWindow<T>, row: WindowRow): ElementAttributes {
  return {
    role: 'rowheader',
    'aria-colindex': 1,
    'aria-sort': row.sort && (row.sort === 'asc' ? 'ascending' : 'descending'),
    className: row.kind === 'group' ? 'group_header' : 'cell_header',
    style: {
      position: 'sticky',
      left: '0px',
      width: px(window.headerWidth),
      height: px(row.height),
      boxSizing: 'border-box',
      zIndex: '1',
    },
  };
}

/** How a cell stands in a comparison. */
function comparisonState<T>(row: WindowRow, column: WindowColumn<T>): 'reference' | 'different' | undefined {
  if (row.kind !== 'field' || !row.referenceItem) return undefined;
  if (column.key === row.referenceKey) return 'reference';

  if (!row.comparable) return undefined;

  const read = (item: unknown) => (item as Record<string, unknown>)[row.dataField];
  return sameValue(read(column.item), read(row.referenceItem)) ? undefined : 'different';
}

export function cellAttributes<T>(row: WindowRow, column: WindowColumn<T>, striped = true): ElementAttributes {
  const comparison = comparisonState(row, column);
  const classes = ['cell', 'cell_record'];
  if (striped && column.index % 2 !== 0) classes.push('cell-striped');
  if (comparison) classes.push(`cell-${comparison}`);

  return {
    role: 'gridcell',
    'aria-colindex': column.index + 2,
    className: classes.join(' '),
    // Said as well as coloured.
    'aria-description':
      comparison && (comparison === 'reference' ? 'Reference' : 'Differs from the reference'),
    'data-primary-key': String(column.key),
    style: {
      position: 'absolute',
      top: '0px',
      left: px(column.left),
      width: px(column.width),
      height: px(row.height),
      boxSizing: 'border-box',
    },
  };
}

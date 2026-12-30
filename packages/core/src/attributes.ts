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
    'aria-multiselectable': window.rows.some((row) => row.kind === 'selection' && row.mode === 'multiple') || undefined,
    className: 'table_container',
    style: { overflow: 'auto', position: 'relative' },
  };
}

const isBottom = (row: WindowRow) => row.kind === 'selection' && row.edge === 'bottom';

export function canvasAttributes<T>(window: GridWindow<T>): ElementAttributes {
  // A column lets the bottom row be pushed to the end, where it can stick.
  const stacked = window.rows.some(isBottom);
  return {
    className: 'table-content-container',
    style: {
      position: 'relative',
      width: px(window.totalWidth),
      height: px(window.totalHeight),
      display: stacked ? 'flex' : 'block',
      flexDirection: 'column',
    },
  };
}

export function rowAttributes<T>(window: GridWindow<T>, row: WindowRow): ElementAttributes {
  // Pinned rows, then the stuck header, come first and stay in the flow, which is what lets them stick.
  const at = row.stuckAt ?? (row.pinned ? row.top : undefined);
  let style: Record<string, string> = { position: 'absolute', top: px(row.top), left: '0px' };
  if (at !== undefined) style = { position: 'sticky', top: px(at), zIndex: '2' };
  if (isBottom(row)) style = { position: 'sticky', bottom: '0px', marginTop: 'auto', flexShrink: '0', zIndex: '2' };

  return {
    role: 'row',
    'aria-rowindex': row.index + 1,
    className: row.kind === 'field' ? 'grid_row' : `grid_row ${row.kind}`,
    ...(row.kind === 'group' ? { 'data-group-name': row.group } : { 'data-data-field': row.dataField }),
    'data-selection': row.kind === 'selection' ? row.edge : undefined,
    style: { ...style, width: px(window.totalWidth), height: px(row.height) },
  };
}

export function headerAttributes<T>(window: GridWindow<T>, row: WindowRow): ElementAttributes {
  return {
    role: 'rowheader',
    'aria-colindex': 1,
    'data-resizable': window.headerResizable || undefined,
    'aria-keyshortcuts': window.headerResizable ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined,
    'aria-sort': row.sort && (row.sort === 'asc' ? 'ascending' : 'descending'),
    className: { field: 'cell_header', group: 'group_header', selection: 'cell_header selection_header' }[row.kind],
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

/** Attributes of the input editing a cell. */
export function editorAttributes<T>(row: WindowRow, column: WindowColumn<T>) {
  return {
    className: 'cell_editor',
    'aria-label': `${row.caption} of ${column.key}`,
    'aria-invalid': column.editing?.error ? 'true' : undefined,
    'aria-description': column.editing?.error,
  };
}

export function cellAttributes<T>(row: WindowRow, column: WindowColumn<T>, striped = true): ElementAttributes {
  const comparison = comparisonState(row, column);
  const classes = ['cell', row.kind === 'selection' ? 'cell_selection' : 'cell_record'];
  if (column.selected) classes.push('cell-selected');
  else if (striped && column.index % 2 !== 0) classes.push('cell-striped');
  if (comparison) classes.push(`cell-${comparison}`);
  if (row.kind === 'field' && column.draft && Object.hasOwn(column.draft, row.dataField)) classes.push('cell-updated');
  if (row.kind === 'field' && column.editing?.dataField === row.dataField) classes.push('cell-editing');

  return {
    role: 'gridcell',
    'aria-colindex': column.index + 2,
    'aria-selected': column.selected,
    className: classes.join(' '),
    // Said as well as coloured.
    'aria-description':
      comparison && (comparison === 'reference' ? 'Reference' : 'Differs from the reference'),
    'data-primary-key': String(column.key),
    'data-resizable': column.resizable || undefined,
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

import type { CellPosition, GridMove, RecordKey } from './types.js';

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

/** Column -1 is the row header. */
export function move(
  rows: readonly string[],
  keys: readonly RecordKey[],
  from: CellPosition,
  direction: GridMove,
  page: number,
): CellPosition | undefined {
  if (rows.length === 0) return undefined;
  let row = rows.indexOf(from.row);
  let column = from.column === undefined ? -1 : keys.findIndex((key) => String(key) === String(from.column));
  const gone = row === -1 || (from.column !== undefined && column === -1);
  if (gone) return { row: rows[0] as string, column: keys[0] };

  const steps: Partial<Record<GridMove, [number, number]>> = {
    left: [0, -1],
    right: [0, 1],
    up: [-1, 0],
    down: [1, 0],
    pageUp: [-page, 0],
    pageDown: [page, 0],
  };
  const [down, across] = steps[direction] ?? [0, 0];
  row += down;
  column += across;
  if (direction === 'home') column = 0;
  if (direction === 'end') column = keys.length - 1;
  if (direction === 'first') [row, column] = [0, 0];
  if (direction === 'last') [row, column] = [rows.length - 1, keys.length - 1];

  row = clamp(row, rows.length - 1);
  column = Math.min(Math.max(column, -1), keys.length - 1);
  return column === -1 ? { row: rows[row] as string } : { row: rows[row] as string, column: keys[column] };
}

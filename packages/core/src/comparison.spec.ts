import { describe, expect, it } from 'vitest';
import { cellAttributes, createTransposedGrid, sameValue, type FieldWindowRow, type GridOptions, type TransposedGrid } from './index.js';

type Item = { id: string; power?: unknown; seal?: unknown; since?: unknown };

const items: Item[] = [
  { id: 'A', power: 5, seal: 'ceramic', since: new Date(2026, 0, 1) },
  { id: 'B', power: 7, seal: 'ceramic', since: new Date(2026, 0, 1) },
  { id: 'C', power: 5, seal: 'ceramic', since: new Date(2026, 0, 1) },
];
const options = (more: Partial<GridOptions<Item>> = {}): GridOptions<Item> => ({
  rows: [
    { dataField: 'power', allowSorting: true },
    { dataField: 'seal', group: 'mechanics' },
    { dataField: 'since' },
  ],
  groups: [{ name: 'mechanics', collapsed: false }],
  items,
  primaryKey: 'id',
  comparison: {},
  ...more,
});
const open = (more: Partial<GridOptions<Item>> = {}) => {
  const grid = createTransposedGrid(options(more));
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 2000, height: 600 });
  return grid;
};
const rows = (grid: TransposedGrid<Item>) => grid.getWindow().rows.map((row) => row.dataField ?? row.group);
const classes = (grid: TransposedGrid<Item>, field: string) => {
  const row = grid.getWindow().rows.find((candidate) => candidate.dataField === field) as FieldWindowRow;
  return grid.getWindow().columns.map((column) =>
    (cellAttributes(row, column, false).className ?? '').replace('cell cell_record', '').trim(),
  );
};

describe('comparison', () => {
  it('marks the reference and the cells that differ from it, the first item by default', () => {
    const grid = open();

    expect(classes(grid, 'power')).toEqual(['cell-reference', 'cell-different', '']);
    expect(classes(grid, 'since')).toEqual(['cell-reference', '', '']);
  });

  it('takes another reference, and falls back to the first item when it is unknown', () => {
    expect(classes(open({ comparison: { reference: 'B' } }), 'power')).toEqual([
      'cell-different',
      'cell-reference',
      'cell-different',
    ]);
    expect(classes(open({ comparison: { reference: 'Z' } }), 'power')[0]).toBe('cell-reference');
  });

  it('keeps the same reference once sorted', () => {
    const grid = open();
    grid.toggleSort('power');
    grid.toggleSort('power');

    expect(classes(grid, 'power')).toEqual(['cell-different', 'cell-reference', '']);
  });

  it('marks nothing without comparison', () => {
    expect(classes(open({ comparison: undefined }), 'power')).toEqual(['', '', '']);
  });

  it('treats the different kinds of empty as the same value', () => {
    const grid = open({ items: [{ id: 'A', power: null }, { id: 'B', power: '' }, { id: 'C' }, { id: 'D', power: 0 }] });

    expect(classes(grid, 'power')).toEqual(['cell-reference', '', '', 'cell-different']);
  });

  it('shows only the rows that differ, and no group left empty', () => {
    const grid = open({ comparison: { onlyDifferences: true } });

    expect(rows(grid)).toEqual(['power']);
    expect(grid.getWindow().rowCount).toBe(1);
  });

  it('follows the items and the options', () => {
    const grid = open({ comparison: { onlyDifferences: true } });
    grid.setOptions(
      options({
        comparison: { onlyDifferences: true },
        items: [items[0]!, { ...items[2]!, seal: 'carbon' }],
      }),
    );
    expect(rows(grid)).toEqual(['mechanics', 'seal']);

    grid.setOptions(options());
    expect(rows(grid)).toEqual(['power', 'since', 'mechanics', 'seal']);
  });
  it('never hides a difference between values it can read', () => {
    expect(sameValue([1, { a: 2 }], [1, { a: 2 }])).toBe(true);
    expect(sameValue({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(sameValue({ a: undefined }, { b: undefined })).toBe(false);
    expect(sameValue([1], { 0: 1 })).toBe(false);
    expect(sameValue(new Set([1]), new Set([2]))).toBe(false);
    expect(sameValue(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false);
  });

  it('does not fail on a value that refers to itself', () => {
    const loop = () => {
      const value: Record<string, unknown> = {};
      value['self'] = value;
      return value;
    };

    expect(sameValue(loop(), loop())).toBe(false);
  });
  it('leaves identity fields out: never marked as different, never hidden', () => {
    const fields = (comparable?: boolean) => [{ dataField: 'id', comparable }, { dataField: 'power' }, { dataField: 'seal' }];
    const grid = open({ rows: fields(false), comparison: { onlyDifferences: true } });

    expect(classes(grid, 'id')).toEqual(['cell-reference', '', '']);
    expect(rows(grid)).toEqual(['id', 'power']);

    grid.setOptions(options({ rows: fields(), comparison: { onlyDifferences: true } }));
    expect(classes(grid, 'id')).toEqual(['cell-reference', 'cell-different', 'cell-different']);
  });

  it('keeps an identity field even when all its values are the same', () => {
    const grid = open({ rows: [{ dataField: 'seal', comparable: false }, { dataField: 'power' }], comparison: { onlyDifferences: true } });

    expect(rows(grid)).toEqual(['seal', 'power']);
  });
});

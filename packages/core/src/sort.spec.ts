import { describe, expect, it } from 'vitest';
import { createTransposedGrid, headerAttributes, type GridOptions, type TransposedGrid } from './index.js';

type Item = { id: string; value?: unknown };

const open = (values: unknown[], options: Partial<GridOptions<Item>> = {}) => {
  const grid = createTransposedGrid<Item>({
    rows: [{ dataField: 'value', allowSorting: true }, { dataField: 'id' }],
    items: values.map((value, i) => ({ id: `P${i}`, value })),
    primaryKey: 'id',
    ...options,
  });
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 4000, height: 400 });
  return grid;
};
const values = (grid: TransposedGrid<Item>) => grid.getWindow().columns.map((column) => column.item.value);
const sorted = (input: unknown[]) => {
  const grid = open(input);
  grid.toggleSort('value');
  return values(grid);
};

describe('sorting', () => {
  it('sorts ascending then descending, one field at a time', () => {
    const grid = open([2, 3, 1], { rows: [{ dataField: 'value', allowSorting: true }, { dataField: 'id', allowSorting: true }] });
    grid.toggleSort('value');
    expect(values(grid)).toEqual([1, 2, 3]);
    grid.toggleSort('value');
    expect(values(grid)).toEqual([3, 2, 1]);
    grid.toggleSort('id');
    expect(values(grid)).toEqual([2, 3, 1]);
    expect(grid.getWindow().rows.map((row) => row.kind === 'field' && row.sort)).toEqual([undefined, 'asc']);
  });

  it('compares each kind of value as a reader would', () => {
    expect(sorted([10, 9, 100])).toEqual([9, 10, 100]);
    expect(sorted(['P10', 'p2', 'P1'])).toEqual(['P1', 'p2', 'P10']);
    expect(sorted([true, false, true])).toEqual([false, true, true]);
    const [january, june] = [new Date(2026, 0, 1), new Date(2026, 5, 1)];
    expect(sorted([june, january])).toEqual([january, june]);
  });

  it('keeps empty values at the end in both directions', () => {
    const grid = open([undefined, 2, null, 1, '', Number.NaN]);
    grid.toggleSort('value');
    expect(values(grid).slice(0, 2)).toEqual([1, 2]);
    grid.toggleSort('value');
    expect(values(grid).slice(0, 2)).toEqual([2, 1]);
  });

  it('keeps the given order between equal values, both ways', () => {
    const grid = open([1, 1, 1]);
    const ids = () => grid.getWindow().columns.map((column) => column.key);
    grid.toggleSort('value');
    grid.toggleSort('value');

    expect(ids()).toEqual(['P0', 'P1', 'P2']);
  });

  it('only sorts the rows that allow it', () => {
    const grid = open([2, 1], { rows: [{ dataField: 'value' }], allowSorting: true });
    grid.toggleSort('value');

    expect(values(grid)).toEqual([2, 1]);
    expect(grid.getWindow().rows[0]).toMatchObject({ sortable: false });
  });

  it('allows every inferred row when the grid does', () => {
    const grid = open([2, 1], { rows: undefined, allowSorting: true });
    grid.toggleSort('value');

    expect(values(grid)).toEqual([1, 2]);
  });

  it('applies the order the options ask for, until the user chooses another', () => {
    const rows = (orderedBy?: 'asc' | 'desc') => [{ dataField: 'value', allowSorting: true, orderedBy }];
    const grid = open([2, 3, 1], { rows: rows('desc') });
    const items = [2, 3, 1].map((value, i) => ({ id: `P${i}`, value }));
    const apply = (orderedBy?: 'asc' | 'desc') => grid.setOptions({ rows: rows(orderedBy), items, primaryKey: 'id' });
    expect(values(grid)).toEqual([3, 2, 1]);

    grid.toggleSort('value');
    apply('desc');
    expect(values(grid)).toEqual([1, 2, 3]);
    apply(undefined);
    apply('desc');
    expect(values(grid)).toEqual([3, 2, 1]);
  });

  it('sorts new items the same way, without touching the given array', () => {
    const grid = open([2, 1]);
    grid.toggleSort('value');
    const items = [{ id: 'a', value: 9 }, { id: 'b', value: 8 }];
    grid.setOptions({ rows: [{ dataField: 'value', allowSorting: true }], items, primaryKey: 'id' });

    expect(values(grid)).toEqual([8, 9]);
    expect(items.map((item) => item.value)).toEqual([9, 8]);
  });

  it('tells assistive technology how the row is ordered', () => {
    const grid = open([2, 1]);
    const header = () => headerAttributes(grid.getWindow(), grid.getWindow().rows[0]!);
    expect(header()['aria-sort']).toBeUndefined();
    grid.toggleSort('value');
    expect(header()['aria-sort']).toBe('ascending');
    grid.toggleSort('value');
    expect(header()['aria-sort']).toBe('descending');
  });

});

import { describe, expect, it, vi } from 'vitest';
import {
  cellAttributes,
  createTransposedGrid,
  viewportAttributes,
  type GridOptions,
  type SelectionOptions,
  type TransposedGrid,
} from './index.js';

type Item = { id: string; power: number };

const items: Item[] = [
  { id: 'A', power: 3 },
  { id: 'B', power: 1 },
  { id: 'C', power: 2 },
];
const options = (selection?: SelectionOptions<Item>, more: Partial<GridOptions<Item>> = {}): GridOptions<Item> => ({
  rows: [{ dataField: 'power', allowSorting: true }],
  items,
  primaryKey: 'id',
  selection,
  ...more,
});
const open = (selection: SelectionOptions<Item> = { mode: 'multiple' }, more: Partial<GridOptions<Item>> = {}) => {
  const grid = createTransposedGrid(options(selection, more));
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 2000, height: 600 });
  return grid;
};
const selected = (grid: TransposedGrid<Item>) => grid.getSelection().selectedItems.map((item) => item.id);
const selectionRow = (grid: TransposedGrid<Item>) => grid.getWindow().rows.find((row) => row.kind === 'selection');

describe('selection', () => {
  it('adds a pinned row of checkboxes on top, only when a mode asks for it', () => {
    const grid = open();

    expect(grid.getWindow().rows[0]).toMatchObject({ kind: 'selection', pinned: true, status: 'none', allowSelectAll: true });
    expect(grid.getWindow().rowCount).toBe(2);
    expect(grid.getWindow().columns[0]!.selected).toBe(false);

    grid.setOptions(options({ mode: 'none' }));
    expect(selectionRow(grid)).toBeUndefined();
    expect(grid.getWindow().columns[0]!.selected).toBeUndefined();
  });

  it('selects several items and tells how much is selected', () => {
    const grid = open();
    grid.toggleSelection('A');
    expect(selectionRow(grid)).toMatchObject({ status: 'some' });
    grid.toggleSelection('C');
    expect(selected(grid)).toEqual(['A', 'C']);
    grid.toggleSelection('A');
    expect(selected(grid)).toEqual(['C']);
  });

  it('keeps a single item in single mode, without select all', () => {
    const grid = open({ mode: 'single' });
    grid.toggleSelection('A');
    grid.toggleSelection('B');
    grid.selectAll(true);

    expect(selected(grid)).toEqual(['B']);
    expect(selectionRow(grid)).toMatchObject({ allowSelectAll: false });
  });

  it('selects and clears everything', () => {
    const grid = open();
    grid.selectAll(true);
    expect(grid.getSelection()).toMatchObject({ status: 'all', areAllSelected: true, mode: 'multiple' });
    grid.selectAll(false);
    expect(selected(grid)).toEqual([]);
  });

  it('selects on a click by default, or on the action asked for', () => {
    const grid = open();
    grid.activate('A', 'doubleClick');
    grid.activate('B', 'click');
    expect(selected(grid)).toEqual(['B']);

    grid.setOptions(options({ mode: 'multiple', selectAction: 'doubleClick' }));
    grid.activate('A', 'click');
    grid.activate('C', 'doubleClick');
    expect(selected(grid)).toEqual(['B', 'C']);

    grid.setOptions(options({ mode: 'multiple', selectAction: 'checkboxOnly' }));
    grid.activate('A', 'click');
    expect(selected(grid)).toEqual(['B', 'C']);
  });

  it('follows the items when they are sorted, filtered or replaced', () => {
    const grid = open();
    grid.toggleSelection('A');
    grid.toggleSort('power');
    expect(grid.getWindow().columns.map((column) => [column.key, column.selected])).toEqual([
      ['B', false],
      ['C', false],
      ['A', true],
    ]);

    grid.setOptions(options({ mode: 'multiple' }, { items: [items[0]!] }));
    expect(grid.getSelection().status).toBe('all');
    grid.setOptions(options({ mode: 'multiple' }, { items: [items[1]!] }));
    expect(selected(grid)).toEqual([]);
  });

  it('announces each change, which can be refused', () => {
    const onSelectionChange = vi.fn((event: { canceled?: boolean }) => {
      event.canceled = true;
    });
    const grid = open({ mode: 'multiple', onSelectionChange });
    grid.toggleSelection('A');

    expect(onSelectionChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedItems: [items[0]], status: 'some' }),
    );
    expect(selected(grid)).toEqual([]);
  });

  it('says which items are selected to assistive technology', () => {
    const grid = open();
    grid.toggleSelection('A');
    const row = grid.getWindow().rows[1]!;
    const [first, second] = grid.getWindow().columns;

    expect(viewportAttributes(grid.getWindow())['aria-multiselectable']).toBe(true);
    expect(cellAttributes(row, first!)).toMatchObject({ 'aria-selected': true, className: 'cell cell_record cell-selected' });
    expect(cellAttributes(row, second!)).toMatchObject({ 'aria-selected': false });
  });
});

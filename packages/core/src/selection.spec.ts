import { describe, expect, it, vi } from 'vitest';
import {
  cellAttributes,
  createTransposedGrid,
  rowAttributes,
  canvasAttributes,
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
  it('puts the checkboxes on top, at the bottom, or both', () => {
    const at = (position?: 'top' | 'bottom' | 'both') =>
      open({ mode: 'multiple', position }).getWindow().rows.map((row) => row.id);

    expect(at()).toEqual(['selection', 'field:power']);
    expect(at('bottom')).toEqual(['field:power', 'selection:bottom']);
    expect(at('both')).toEqual(['selection', 'field:power', 'selection:bottom']);
  });

  it('keeps the bottom checkboxes stuck to the bottom of the area', () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ dataField: `f${i}` }));
    const grid = open({ mode: 'multiple', position: 'both' }, { rows: many });
    grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 300 });
    const window = grid.getWindow();
    const bottom = window.rows.at(-1)!;

    expect(window.rowCount).toBe(52);
    expect(bottom).toMatchObject({ id: 'selection:bottom', index: 51 });
    expect(rowAttributes(window, bottom)).toMatchObject({
      'data-selection': 'bottom',
      style: { position: 'sticky', bottom: '0px', marginTop: 'auto' },
    });
    expect(canvasAttributes(window).style).toMatchObject({ display: 'flex', flexDirection: 'column' });
    grid.setViewport({ scrollLeft: 0, scrollTop: 900, width: 800, height: 300 });
    expect(grid.getWindow().rows.at(-1)!.id).toBe('selection:bottom');
    expect(grid.navigate({ row: 'field:f0', column: 'A' }, 'last')).toEqual({ row: 'selection:bottom', column: 'C' });
  });
});

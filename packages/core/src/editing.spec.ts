import { describe, expect, it, vi } from 'vitest';
import {
  cellAttributes,
  createTransposedGrid,
  type EditingOptions,
  type GridOptions,
  type TransposedGrid,
} from './index.js';

type Item = { id: string; name: string; power: number; active: boolean; rights?: { allowUpdating: boolean } };

const items: Item[] = [
  { id: 'A', name: 'Pump A', power: 3, active: true },
  { id: 'B', name: 'Pump B', power: 1, active: false },
];
const rows = [
  { dataField: 'name', editing: { allowUpdating: false } },
  { dataField: 'power', allowSorting: true },
  { dataField: 'active' },
];
const options = (editing: EditingOptions = {}, more: Partial<GridOptions<Item>> = {}): GridOptions<Item> => ({
  rows,
  items,
  primaryKey: 'id',
  editing: { allowUpdating: true, ...editing },
  ...more,
});
const open = (editing?: EditingOptions, more?: Partial<GridOptions<Item>>) => {
  const grid = createTransposedGrid(options(editing, more));
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 2000, height: 600 });
  return grid;
};
const column = (grid: TransposedGrid<Item>, key: string) => grid.getWindow().columns.find((c) => c.key === key)!;
const editing = (grid: TransposedGrid<Item>) => {
  const found = grid.getWindow().columns.find((c) => c.editing);
  return found && `${found.key}.${found.editing!.dataField}`;
};

describe('editing', () => {
  it('allows nothing unless told, by grid, row then item', () => {
    expect(open({ allowUpdating: false }).startEdit('A', 'power')).toBe(false);
    expect(open().startEdit('A', 'name')).toBe(false);
    const own = [{ ...items[0]!, rights: { allowUpdating: false } }, items[1]!];
    const grid = open({ optionRowName: 'rights' }, { items: own });

    expect(grid.startEdit('A', 'power')).toBe(false);
    expect(grid.startEdit('B', 'power')).toBe(true);
  });

  it('opens an editor of the type of the value', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    expect(column(grid, 'A').editing).toMatchObject({ dataField: 'power', type: 'number', input: '3' });
    grid.startEdit('B', 'active');
    expect(column(grid, 'B').editing).toMatchObject({ type: 'checkbox', input: false });
    expect(column(grid, 'A').editing).toBeUndefined();
  });

  it('keeps changes aside: the given items are never modified', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    grid.setEditValue(5);

    expect(column(grid, 'A').item.power).toBe(5);
    expect(column(grid, 'A').original.power).toBe(3);
    expect(items[0]!.power).toBe(3);
    expect(cellAttributes(grid.getWindow().rows[1]!, column(grid, 'A')).className).toContain('cell-updated');
    expect(grid.getChanges().updated).toEqual([
      expect.objectContaining({ primaryKeyValue: 'A', original: items[0], item: { ...items[0], power: 5 } }),
    ]);
  });

  it('forgets a change typed back to the original value', () => {
    const onStart = vi.fn();
    const onEnd = vi.fn();
    const grid = open({ onStart, onEnd });
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    grid.setEditValue(3);

    expect(grid.getChanges().updated).toEqual([]);
    expect([onStart.mock.calls.length, onEnd.mock.calls.length]).toEqual([1, 1]);
  });

  it('closes on commit, and Escape gives back the value found when opening', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    expect(grid.commitEdit()).toBe(true);
    grid.startEdit('A', 'power');
    grid.setEditValue(9);
    grid.revertEdit();

    expect(editing(grid)).toBeUndefined();
    expect(column(grid, 'A').item.power).toBe(5);
  });

  it('restores the original value on demand', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    grid.undoEdit();

    expect(column(grid, 'A').editing).toMatchObject({ input: '3' });
    expect(grid.getChanges().updated).toEqual([]);
  });

  it('keeps the editor open on a refused value, with its message', () => {
    const grid = open({
      onValidate: (event) => {
        if (event.value === -1) {
          event.isValid = false;
          event.message = 'Must be positive';
        }
      },
    });
    grid.startEdit('A', 'power');
    grid.setEditValue(-1);

    expect(column(grid, 'A').editing!.error).toBe('Must be positive');
    expect(grid.commitEdit()).toBe(false);
    expect(grid.startEdit('B', 'power')).toBe(false);
    expect(grid.saveEdit()).toBe(false);
    grid.revertEdit();
    expect(column(grid, 'A').item.power).toBe(3);
  });

  it('moves down the editable fields, then to the next item, and stops at the end', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    const visited = [editing(grid)];
    while (grid.editNext()) visited.push(editing(grid));

    expect(visited).toEqual(['A.power', 'A.active', 'B.power', 'B.active']);
    expect(editing(grid)).toBeUndefined();
    grid.startEdit('B', 'power');
    grid.editNext(-1);
    expect(editing(grid)).toBe('A.active');
  });

  it('starts on the asked action, instead of selecting', () => {
    const grid = open({ startEditAction: 'doubleClick' }, { selection: { mode: 'multiple' } });
    grid.activate('A', 'doubleClick', 'power');
    expect(editing(grid)).toBe('A.power');
    expect(grid.getSelection().status).toBe('none');
    grid.activate('B', 'click', 'name');
    expect(grid.getSelection().status).toBe('some');
  });

  it('hands over the changes on save, then shows them as the current values', () => {
    const onSave = vi.fn();
    const grid = open({ onSave });
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    expect(grid.saveEdit()).toBe(true);

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ data: [{ ...items[0], power: 5 }, items[1]], original: items }),
    );
    expect(grid.getChanges().updated).toEqual([]);
    expect(column(grid, 'A').item.power).toBe(5);
    grid.setOptions(options({ onSave }));
    expect(column(grid, 'A').item.power).toBe(5);
  });

  it('drops the changes on cancel, unless refused', () => {
    let refuse = true;
    const grid = open({ onCancel: (event) => void (event.cancelEdit = !refuse) });
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    grid.cancelEdit();
    expect(column(grid, 'A').item.power).toBe(5);
    refuse = false;
    grid.cancelEdit();

    expect(column(grid, 'A').item.power).toBe(3);
    expect(editing(grid)).toBeUndefined();
  });

  it('keeps pending changes of the items still there when new ones arrive', () => {
    const grid = open();
    grid.startEdit('A', 'power');
    grid.setEditValue(5);
    grid.setOptions(options({}, { items: [{ ...items[0]!, name: 'Renamed' }, items[1]!] }));
    expect(column(grid, 'A').item).toMatchObject({ name: 'Renamed', power: 5 });

    grid.setOptions(options({}, { items: [items[1]!] }));
    expect(grid.getChanges().updated).toEqual([]);
  });

  it('moves nothing while editing', () => {
    const grid = open({}, { comparison: { onlyDifferences: true } });
    grid.toggleSort('power');
    grid.startEdit('B', 'power');
    grid.setEditValue(3);

    expect(grid.getWindow().columns.map((c) => c.key)).toEqual(['B', 'A']);
    expect(grid.getWindow().rows.map((r) => r.dataField)).toContain('power');
    expect(cellAttributes(grid.getWindow().rows[1]!, column(grid, 'B')).className).not.toContain('cell-different');
  });

  it('keeps the edited cell rendered wherever the scroll is', () => {
    const many = Array.from({ length: 100 }, (_, i) => ({ id: `P${i}`, name: 'n', power: i, active: true }));
    const grid = open({}, { items: many });
    grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 400 });
    grid.startEdit('P0', 'power');
    grid.setViewport({ scrollLeft: 9000, scrollTop: 0, width: 800, height: 400 });

    expect(grid.getWindow().columns[0]).toMatchObject({ key: 'P0' });
  });
});

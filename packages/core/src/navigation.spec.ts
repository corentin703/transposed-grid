import { describe, expect, it } from 'vitest';
import { createTransposedGrid, type CellPosition, type GridMove } from './index.js';

const items = Array.from({ length: 100 }, (_, i) => ({ id: `P${i}`, a: i, b: i, c: i }));
const open = () => {
  const grid = createTransposedGrid({
    rows: [{ dataField: 'a' }, { dataField: 'b', group: 'g' }, { dataField: 'c', group: 'g' }],
    groups: [{ name: 'g', collapsed: false }],
    items,
    primaryKey: 'id',
  });
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 400 });
  return grid;
};

describe('keyboard navigation', () => {
  const from: CellPosition = { row: 'field:a', column: 'P0' };

  it.each<[GridMove, CellPosition]>([
    ['right', { row: 'field:a', column: 'P1' }],
    ['left', { row: 'field:a' }],
    ['down', { row: 'group:g', column: 'P0' }],
    ['up', { row: 'field:a', column: 'P0' }],
    ['end', { row: 'field:a', column: 'P99' }],
    ['home', { row: 'field:a', column: 'P0' }],
    ['last', { row: 'field:c', column: 'P99' }],
    ['pageDown', { row: 'field:c', column: 'P0' }],
  ])('moves %s', (move, expected) => {
    expect(open().navigate(from, move, 10)).toEqual(expected);
  });

  it('comes back to the first cell when the position is gone', () => {
    expect(open().navigate({ row: 'field:zz', column: 'nope' }, 'right')).toEqual({ row: 'field:a', column: 'P0' });
  });

  it('keeps the focused cell rendered, row and column', () => {
    const grid = open();
    grid.keepRow('field:c', 'P99');

    expect(grid.getWindow().columns.at(-1)!.key).toBe('P99');
  });
});

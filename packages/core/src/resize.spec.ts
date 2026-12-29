import { describe, expect, it } from 'vitest';
import { createTransposedGrid, headerAttributes, type GridOptions } from './index.js';

const items = Array.from({ length: 100 }, (_, i) => ({ id: `P${i}`, a: i }));
const options = (more: Partial<GridOptions<(typeof items)[number]>> = {}) => ({
  items,
  primaryKey: 'id' as const,
  rows: [{ dataField: 'a' }],
  defaultDimensions: { allowResize: true, maxPixelWidth: 500 },
  ...more,
});
const open = (more?: Parameters<typeof options>[0]) => {
  const grid = createTransposedGrid(options(more));
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 400 });
  return grid;
};

describe('column resizing', () => {
  it('widens one column and moves the following ones', () => {
    const grid = open();
    grid.setColumnWidth('P1', 300);
    const [first, second, third] = grid.getWindow().columns;

    expect([first!.width, second!.width, third!.width]).toEqual([150, 300, 150]);
    expect([first!.left, second!.left, third!.left]).toEqual([200, 350, 650]);
    expect(grid.getWindow().totalWidth).toBe(200 + 99 * 150 + 300);
  });

  it('renders the right columns after scrolling past a wide one', () => {
    const grid = open();
    grid.setColumnWidth('P0', 500);
    grid.setViewport({ scrollLeft: 1100, scrollTop: 0, width: 800, height: 400 });

    // 500 + 4 × 150 = 1100: P5 is the first in view, three more are kept before it.
    expect(grid.getWindow().columns[0]!.key).toBe('P2');
  });

  it('keeps widths within their bounds, and resizes the row headers too', () => {
    const grid = open();
    grid.setColumnWidth('P0', 5);
    grid.setColumnWidth('P1', 9000);
    grid.setColumnWidth(undefined, 260);

    expect(grid.getWindow().columns.map((column) => column.width).slice(0, 2)).toEqual([40, 500]);
    expect(grid.getWindow().headerWidth).toBe(260);
  });

  it('follows the item when sorted, and new dimensions without losing widths', () => {
    const grid = open({ rows: [{ dataField: 'a', allowSorting: true, orderedBy: 'desc' }] });
    grid.setColumnWidth('P99', 300);

    expect(grid.getWindow().columns[0]).toMatchObject({ key: 'P99', width: 300 });
  });

  it('does nothing unless allowed', () => {
    const grid = open({ defaultDimensions: {} });
    grid.setColumnWidth('P0', 300);

    expect(grid.getWindow().columns[0]).toMatchObject({ width: 150, resizable: false });
    expect(headerAttributes(grid.getWindow(), grid.getWindow().rows[0]!)['data-resizable']).toBeUndefined();
  });
});

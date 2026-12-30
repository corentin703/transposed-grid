import { describe, expect, it } from 'vitest';
import { createTransposedGrid, rowAttributes } from './index.js';

// One pinned row (32 px), then two groups of ten fields: g1 starts at 32, g2 at 384.
const rows = [
  { dataField: 'id' },
  ...Array.from({ length: 20 }, (_, i) => ({ dataField: `f${i}`, group: i < 10 ? 'g1' : 'g2' })),
];
const open = (scrollTop: number, height = 200) => {
  const grid = createTransposedGrid({
    rows,
    groups: [
      { name: 'g1', collapsed: false },
      { name: 'g2', collapsed: false },
    ],
    items: [{ id: 'A' }],
    primaryKey: 'id',
  });
  grid.setViewport({ scrollLeft: 0, scrollTop, width: 800, height });
  return grid.getWindow();
};
const stuck = (scrollTop: number) => open(scrollTop).rows.find((row) => row.stuckAt !== undefined);

describe('sticky group headers', () => {
  it('keeps the header of the scrolled group under the pinned rows', () => {
    const window = open(200);
    const header = window.rows.find((row) => row.stuckAt !== undefined)!;

    expect(header).toMatchObject({ id: 'group:g1', stuckAt: 32 });
    expect(rowAttributes(window, header).style).toMatchObject({ position: 'sticky', top: '32px', zIndex: '2' });
    expect(window.rows.filter((row) => row.id === 'group:g1')).toHaveLength(1);
  });

  it('hands over to the next group once its header gets there', () => {
    expect(stuck(352)).toMatchObject({ id: 'group:g1' });
    expect(stuck(353)).toMatchObject({ id: 'group:g2', stuckAt: 32 });
  });

  it('leaves a header in its place as long as it has not moved', () => {
    expect(stuck(0)).toBeUndefined();
  });

  it('keeps the rows in order, so that no element moves', () => {
    const indexes = open(200).rows.map((row) => row.index);

    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
  });

  it('gives up in an area too small to hold it', () => {
    expect(open(200, 100).rows.some((row) => row.stuckAt !== undefined)).toBe(false);
  });
});

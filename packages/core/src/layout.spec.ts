import { describe, expect, it, vi } from 'vitest';
import { createTransposedGrid, type GridOptions, type GridViewport } from './index.js';

type Item = Record<string, number>;

// Shared CI runners are slower: the thresholds are tripled there.
const CI_FACTOR = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env['CI'] ? 3 : 1;

const makeItems = (count: number): Item[] => Array.from({ length: count }, (_, id) => ({ id }));
const makeRows = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ dataField: `f${i}`, group: `g${Math.floor(i / 20)}` }));
const groups = Array.from({ length: 10 }, (_, i) => ({ name: `g${i}`, collapsed: false }));

const options: GridOptions<Item> = { rows: makeRows(200), groups, items: makeItems(100), primaryKey: 'id' };
const view = (viewport: Partial<GridViewport> = {}): GridViewport => ({
  scrollLeft: 0,
  scrollTop: 0,
  width: 800,
  height: 320,
  ...viewport,
});

const windowOf = (overrides: Partial<GridOptions<Item>> = {}, viewport: Partial<GridViewport> = {}) => {
  const grid = createTransposedGrid({ ...options, ...overrides });
  grid.setViewport(view(viewport));
  return grid.getWindow();
};

describe('columns', () => {
  // 800 - 200 of headers = 600 px, four 150 px columns, plus the overscan of 3
  it('renders the visible columns plus the overscan', () => {
    expect(windowOf().columns.map((c) => c.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('follows the horizontal scroll', () => {
    const { columns } = windowOf({}, { scrollLeft: 1500 });

    expect([columns[0]?.index, columns.at(-1)?.index, columns[0]?.left]).toEqual([7, 16, 200 + 7 * 150]);
  });

  it('brings the window back when items shrink under a scrolled position', () => {
    const grid = createTransposedGrid(options);
    grid.setViewport(view({ scrollLeft: 14_000 }));
    grid.setOptions({ ...options, items: makeItems(5) });

    expect(grid.getWindow().columns.map((c) => c.index)).toEqual([0, 1, 2, 3, 4]);
  });

  it('keeps one column when the area is narrower than the headers', () => {
    expect(windowOf({}, { width: 50 }).columns.length).toBeGreaterThan(0);
  });

  it.each([
    [{ defaultDimensions: { initialPixelWidth: 80 } }, 80, 200],
    [{ defaultDimensions: { minPixelWidth: 180 } }, 180, 200],
    [{ defaultDimensions: { maxPixelWidth: 90 } }, 90, 200],
    [{ headerDimensions: { initialPixelWidth: 120 } }, 150, 120],
  ])('applies dimensions %o', (overrides, columnWidth, headerWidth) => {
    const window = windowOf(overrides);

    expect([window.columns[0]?.width, window.headerWidth]).toEqual([columnWidth, headerWidth]);
  });
});

describe('rows', () => {
  it('renders only the rows in view plus the overscan', () => {
    // headers of g0 then fields, 32 px each: 10 visible + 3 after
    expect(windowOf().rows.map((r) => r.index)).toEqual(Array.from({ length: 13 }, (_, i) => i));
  });

  it('follows the vertical scroll', () => {
    // The header of the group being scrolled comes first: it stays in sight.
    const [header, ...rows] = windowOf({}, { scrollTop: 3200 }).rows;
    expect(header).toMatchObject({ kind: 'group', stuckAt: 0 });

    expect([rows[0]?.index, rows.at(-1)?.index, rows[0]?.top]).toEqual([97, 112, 97 * 32]);
  });

  it('uses per-row heights within their limits', () => {
    const { rows, totalHeight } = windowOf({
      rows: [
        { dataField: 'a', dimensions: { pixelHeight: 50 } },
        { dataField: 'b', dimensions: { pixelHeight: 500, maxPixelHeight: 60 } },
      ],
      defaultDimensions: { pixelHeight: 20 },
    });

    expect([rows.map((r) => r.height), totalHeight]).toEqual([[50, 60], 110]);
  });

  it('renders nothing while the area has no size, but keeps the totals', () => {
    const window = windowOf({}, { width: 0, height: 0 });

    expect([window.rows, window.columns, window.columnCount]).toEqual([[], [], 100]);
  });

  it('does not notify for a scroll that changes nothing visible', () => {
    const grid = createTransposedGrid(options);
    grid.setViewport(view({ scrollLeft: 10 }));
    const listener = vi.fn();
    grid.subscribe(listener);
    grid.setViewport(view({ scrollLeft: 11 }));

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('performance on 10 000 items x 200 fields', () => {
  const big = { ...options, items: makeItems(10_000) };

  it('builds in less than 200 ms', () => {
    const start = performance.now();
    createTransposedGrid(big);

    expect(performance.now() - start).toBeLessThan(200 * CI_FACTOR);
  });

  it('computes a window in less than 4 ms', () => {
    const grid = createTransposedGrid(big);
    const start = performance.now();
    for (let step = 1; step <= 100; step++) grid.setViewport(view({ scrollLeft: step * 1000, scrollTop: step * 50 }));

    expect((performance.now() - start) / 100).toBeLessThan(4 * CI_FACTOR);
  });
});

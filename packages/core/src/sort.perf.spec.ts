import { expect, it } from 'vitest';
import { createTransposedGrid } from './index.js';

it('sorts 10,000 items within the 100 ms of the design', () => {
  const factor = (globalThis as { process?: { env: Record<string, string> } }).process?.env['CI'] ? 3 : 1;
  const grid = createTransposedGrid({
    rows: [{ dataField: 'name', allowSorting: true }],
    items: Array.from({ length: 10_000 }, (_, i) => ({ id: `P${i}`, name: `Pump ${(i * 7919) % 10_000}` })),
    primaryKey: 'id',
  });
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 4000, height: 400 });
  const start = performance.now();
  grid.toggleSort('name');

  expect(performance.now() - start).toBeLessThan(100 * factor);
});

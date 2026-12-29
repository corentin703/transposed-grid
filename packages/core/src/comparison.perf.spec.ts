import { expect, it } from 'vitest';
import { createTransposedGrid } from './index.js';

it('finds the differing rows of 10,000 items and 200 fields within 300 ms', () => {
  const factor = (globalThis as { process?: { env: Record<string, string> } }).process?.env['CI'] ? 3 : 1;
  const rows = Array.from({ length: 200 }, (_, i) => ({ dataField: `f${i}` }));
  // A guard against regressions, not a target: reading the 2 million values alone takes about 100 ms.
  // Worst case: identical everywhere, so every value has to be read.
  const same = Object.fromEntries(rows.map((row) => [row.dataField, 1]));
  const items = Array.from({ length: 10_000 }, (_, i) => ({ ...same, id: `P${i}` }));
  const grid = createTransposedGrid({ rows, items, primaryKey: 'id' });
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 1200, height: 600 });
  const start = performance.now();
  grid.setOptions({ rows, items, primaryKey: 'id', comparison: { onlyDifferences: true } });

  expect(performance.now() - start).toBeLessThan(300 * factor);
  expect(grid.getWindow().rowCount).toBe(0);
});

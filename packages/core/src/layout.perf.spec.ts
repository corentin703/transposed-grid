import { expect, it } from 'vitest';
import { createTransposedGrid } from './index.js';

// The reference set of the design, §9.
const factor = (globalThis as { process?: { env: Record<string, string> } }).process?.env['CI'] ? 3 : 1;
const groups = Array.from({ length: 10 }, (_, i) => ({ name: `g${i}`, collapsed: false }));
const rows = Array.from({ length: 200 }, (_, i) => ({ dataField: `f${i}`, group: `g${i % 10}` }));
const fields = Object.fromEntries(rows.map((row) => [row.dataField, 1]));
const items = Array.from({ length: 10_000 }, (_, i) => ({ ...fields, id: `P${i}` }));
const open = () => createTransposedGrid({ rows, groups, items, primaryKey: 'id' });

it('starts on 10,000 items within 200 ms', () => {
  const start = performance.now();
  open();

  expect(performance.now() - start).toBeLessThan(200 * factor);
});

it('computes the window of a scroll within 4 ms', () => {
  const grid = open();
  grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 1280, height: 720 });
  const start = performance.now();
  for (let i = 1; i <= 100; i++) grid.setViewport({ scrollLeft: i * 997, scrollTop: i * 53, width: 1280, height: 720 });

  expect((performance.now() - start) / 100).toBeLessThan(4 * factor);
});

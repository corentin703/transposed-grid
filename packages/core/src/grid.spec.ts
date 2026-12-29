import { describe, expect, it, vi } from 'vitest';
import { createTransposedGrid, type GridOptions } from './index.js';
import { errorCode, HUGE } from './test-utils.js';

type Pump = { ref: string; flow?: number; pressure?: number };

const items: Pump[] = [
  { ref: 'A', flow: 12, pressure: 6 },
  { ref: 'B', flow: 18 },
];
const rows = [{ dataField: 'flow', caption: 'Flow' }, { dataField: 'pressure' }];

const build = (overrides: Partial<GridOptions<Pump>> = {}) => {
  const grid = createTransposedGrid<Pump>({ rows, items, primaryKey: 'ref', ...overrides });
  grid.setViewport(HUGE);
  return grid;
};

describe('data', () => {
  it('turns each item into a column keyed by the primary key', () => {
    expect(build().getWindow().columns.map((c) => [c.key, c.item])).toEqual([
      ['A', items[0]],
      ['B', items[1]],
    ]);
  });

  it('turns each row definition into a row, captioned by dataField by default', () => {
    expect(build().getWindow().rows.map((r) => [r.id, r.dataField, r.caption])).toEqual([
      ['field:flow', 'flow', 'Flow'],
      ['field:pressure', 'pressure', 'pressure'],
    ]);
  });

  it('infers rows from the first item when none are given', () => {
    expect(build({ rows: undefined }).getWindow().rows.map((r) => r.dataField)).toEqual(['ref', 'flow', 'pressure']);
  });

  it('leaves out rows marked invisible', () => {
    const grid = build({ rows: [{ dataField: 'flow', visible: false }, { dataField: 'pressure' }] });

    expect(grid.getWindow().rows.map((r) => r.dataField)).toEqual(['pressure']);
  });

  it('accepts an empty item list', () => {
    expect(build({ items: [] }).getWindow().columns).toEqual([]);
  });

  it('accepts numeric keys, zero included', () => {
    const grid = createTransposedGrid({ items: [{ id: 0 }], primaryKey: 'id' });
    grid.setViewport(HUGE);

    expect(grid.getWindow().columns[0]?.key).toBe(0);
  });

  it('rejects a missing primary key, even without items', () => {
    expect(errorCode(() => createTransposedGrid({ items: [], primaryKey: '' as never }))).toBe('missing-primary-key');
  });

  it('rejects two items sharing a key, 1 and "1" included', () => {
    expect(errorCode(() => build({ items: [{ ref: 'A' }, { ref: 'A' }] }))).toBe('duplicate-record-key');
    expect(errorCode(() => createTransposedGrid({ items: [{ id: 1 }, { id: '1' }], primaryKey: 'id' }))).toBe(
      'duplicate-record-key',
    );
  });

  it.each([undefined, null, '', Number.NaN, {}])('rejects %o as an item key', (ref) => {
    expect(errorCode(() => createTransposedGrid({ items: [{ ref }], primaryKey: 'ref' }))).toBe('invalid-record-key');
  });

  it('rejects two rows sharing a dataField', () => {
    expect(errorCode(() => build({ rows: [{ dataField: 'flow' }, { dataField: 'flow' }] }))).toBe(
      'duplicate-data-field',
    );
  });
});

describe('updates', () => {
  it('returns the same window while nothing changes', () => {
    const grid = build();
    const first = grid.getWindow();
    grid.setViewport(HUGE);
    grid.setOptions({ rows, items, primaryKey: 'ref' });

    expect(grid.getWindow()).toBe(first);
  });

  it('stays quiet when options are rebuilt with the same content', () => {
    const grid = build();
    const listener = vi.fn();
    grid.subscribe(listener);
    grid.setOptions({ rows: rows.map((row) => ({ ...row })), items: [...items], primaryKey: 'ref' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('notifies when an item is replaced, until unsubscribed', () => {
    const grid = build();
    const listener = vi.fn();
    const unsubscribe = grid.subscribe(listener);
    grid.setOptions({ rows, items: [{ ref: 'A', flow: 99 }], primaryKey: 'ref' });
    unsubscribe();
    grid.setOptions({ rows, items, primaryKey: 'ref' });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous state when new options are rejected', () => {
    const grid = build();
    expect(errorCode(() => grid.setOptions({ items: [{ ref: 'A' }, { ref: 'A' }], primaryKey: 'ref' }))).toBe(
      'duplicate-record-key',
    );

    expect(grid.getWindow().columns).toHaveLength(2);
  });
});

describe('state consistency', () => {
  const groupsOf = (collapsed: boolean) => [{ name: 'g', collapsed }];
  const options = (collapsed: boolean) => ({
    rows: [{ dataField: 'a', group: 'g' }],
    groups: groupsOf(collapsed),
    items: [{ id: 'x' }],
    primaryKey: 'id' as const,
  });

  it('lets the application reopen a group the user collapsed and it mirrored', () => {
    const grid = createTransposedGrid(options(false));
    grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 400 });
    grid.toggleGroup('g');
    grid.setOptions(options(true));
    grid.setOptions(options(false));

    expect(grid.getWindow().rows.map((row) => row.kind)).toEqual(['group', 'field']);
  });

  it('is not broken by an items array shortened in place', () => {
    const items = Array.from({ length: 50 }, (_, i) => ({ id: `P${i}` }));
    const grid = createTransposedGrid({ items, primaryKey: 'id' });
    grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 400 });
    items.length = 2;
    grid.setViewport({ scrollLeft: 6000, scrollTop: 0, width: 800, height: 400 });

    expect(grid.getWindow().columns.every((column) => column.item !== undefined)).toBe(true);
  });

  it('keeps a given row rendered once scrolled away from it', () => {
    const rows = Array.from({ length: 200 }, (_, i) => ({ dataField: `f${i}` }));
    const grid = createTransposedGrid({ rows, items: [{ id: 'x' }], primaryKey: 'id' });
    const scrollTo = (scrollTop: number) => grid.setViewport({ scrollLeft: 0, scrollTop, width: 800, height: 320 });
    const ids = () => grid.getWindow().rows.map((row) => row.id);
    scrollTo(0);
    grid.keepRow('field:f0');
    scrollTo(3200);

    expect(ids()[0]).toBe('field:f0');
    expect(ids()).toContain('field:f100');
    scrollTo(0);
    expect(ids().filter((id) => id === 'field:f0')).toHaveLength(1);
    grid.keepRow('field:f150');
    expect(ids().at(-1)).toBe('field:f150');
    grid.keepRow(undefined);
    expect(ids()).not.toContain('field:f150');
  });
});

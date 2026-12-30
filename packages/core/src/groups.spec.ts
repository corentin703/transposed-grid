import { describe, expect, it, vi } from 'vitest';
import { createTransposedGrid, type GridOptions, type GroupToggledEvent } from './index.js';
import { HUGE } from './test-utils.js';

type Item = { id: number };

const rows = [
  { dataField: 'a', group: 'tech' },
  { dataField: 'name' },
  { dataField: 'ref', group: 'identity' },
  { dataField: 'b', group: 'tech' },
];
const options: GridOptions<Item> = {
  rows,
  items: [{ id: 1 }],
  primaryKey: 'id',
  groups: [{ name: 'tech', caption: 'Technical', collapsed: false }],
  fixedGroups: [{ name: 'identity', collapsed: false }],
};

const build = (overrides: Partial<GridOptions<Item>> = {}, height = HUGE.height) => {
  const grid = createTransposedGrid({ ...options, ...overrides });
  grid.setViewport({ ...HUGE, height });
  return grid;
};
const ids = (grid: ReturnType<typeof build>) => grid.getWindow().rows.map((row) => row.id);

describe('groups', () => {
  it('orders ungrouped rows, then fixed groups, then the others', () => {
    expect(ids(build())).toEqual(['field:name', 'group:identity', 'field:ref', 'group:tech', 'field:a', 'field:b']);
  });

  it('captions a group header, by name when it has no caption', () => {
    const headers = build().getWindow().rows.filter((row) => row.kind === 'group');

    expect(headers.map((row) => [row.group, row.caption, row.collapsed])).toEqual([
      ['identity', 'identity', false],
      ['tech', 'Technical', false],
    ]);
  });

  it('hides the rows of a collapsed group, then shows them again', () => {
    const grid = build();
    grid.toggleGroup('tech');
    expect(ids(grid)).toEqual(['field:name', 'group:identity', 'field:ref', 'group:tech']);

    grid.toggleGroup('tech');
    expect(ids(grid)).toHaveLength(6);
  });

  it('keeps a toggle when options are passed again unchanged', () => {
    const grid = build();
    grid.toggleGroup('tech');
    grid.setOptions({ ...options });

    expect(ids(grid)).not.toContain('field:a');
  });

  it('lets a listener see the toggle and refuse it', () => {
    const onGroupToggled = vi.fn((event: GroupToggledEvent) => {
      event.collapsed = false;
    });
    const grid = build({ onGroupToggled });
    grid.toggleGroup('tech');

    expect(onGroupToggled).toHaveBeenCalledWith(expect.objectContaining({ rows: [rows[0], rows[3]] }));
    expect(ids(grid)).toContain('field:a');
  });

  it('ignores an unknown group name', () => {
    const grid = build();
    const before = grid.getWindow();
    grid.toggleGroup('nope');

    expect(grid.getWindow()).toBe(before);
  });

  it('treats a row citing an unknown group as ungrouped', () => {
    const grid = build({ rows: [{ dataField: 'x', group: 'nope' }] });

    expect(ids(grid)).toEqual(['field:x']);
  });
});

describe('pinned rows', () => {
  it('pins ungrouped rows and fixed groups', () => {
    expect(build().getWindow().rows.map((row) => row.pinned)).toEqual([true, true, true, false, false, false]);
  });

  it('unpins everything when the pinned part exceeds half the height', () => {
    // 3 pinned rows of 32 px in a 150 px area
    expect(build({}, 150).getWindow().rows.some((row) => row.pinned)).toBe(false);
  });

  it('keeps pinned rows while scrolling and windows the rest below them', () => {
    const many = Array.from({ length: 100 }, (_, i) => ({ dataField: `f${i}`, group: 'tech' }));
    const grid = build({ rows: [{ dataField: 'name' }, ...many] });
    grid.setViewport({ ...HUGE, height: 320, scrollTop: 1600 });
    const { rows: shown } = grid.getWindow();

    // Then the header of the group, kept in sight; rows under them start at scrollTop + 32: index 51
    expect([shown[0]?.id, shown[1]?.id, shown[2]?.index]).toEqual(['field:name', 'group:tech', 48]);
    expect(shown[1]?.stuckAt).toBe(32);
  });

  it('scrolls 200 ungrouped rows instead of pinning them', () => {
    const grid = build({ rows: Array.from({ length: 200 }, (_, i) => ({ dataField: `f${i}` })), groups: [] });
    grid.setViewport({ ...HUGE, height: 320, scrollTop: 3200 });

    expect(grid.getWindow().rows[0]?.index).toBe(97);
  });
});

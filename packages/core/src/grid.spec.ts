import { describe, expect, it } from 'vitest';
import { createGrid, GridError, type GridErrorCode } from './index.js';

type Pump = { ref: string; flow?: number; pressure?: number };

const fields = [{ id: 'flow', label: 'Flow (m³/h)' }, { id: 'pressure' }];
const records: Pump[] = [
  { ref: 'A', flow: 12, pressure: 6 },
  { ref: 'B', flow: 18 },
];

const build = (overrides: Partial<Parameters<typeof createGrid<Pump>>[0]> = {}) =>
  createGrid<Pump>({ fields, records, primaryKey: 'ref', ...overrides });

const errorCode = (run: () => unknown): GridErrorCode | undefined => {
  try {
    run();
  } catch (error) {
    if (error instanceof GridError) return error.code;
    throw error;
  }
  return undefined;
};

describe('createGrid', () => {
  it('turns each record into a column, keyed by the primary key', () => {
    expect(build().columns).toEqual([
      { key: 'A', record: records[0] },
      { key: 'B', record: records[1] },
    ]);
  });

  it('turns each field into a row, in the declared order', () => {
    expect(build().rows.map((row) => row.field.id)).toEqual(['flow', 'pressure']);
  });

  it('labels a row with the field id when no label is given', () => {
    expect(build().rows.map((row) => row.label)).toEqual(['Flow (m³/h)', 'pressure']);
  });

  it('gives each row one cell per record, undefined when the value is absent', () => {
    expect(build().rows[1]?.cells).toEqual([
      { key: 'A', value: 6 },
      { key: 'B', value: undefined },
    ]);
  });

  it('keeps the rows when there is no record', () => {
    const grid = build({ records: [] });

    expect(grid.columns).toEqual([]);
    expect(grid.rows.map((row) => row.cells)).toEqual([[], []]);
  });

  it('accepts numeric keys, zero included', () => {
    const grid = createGrid({ fields: [], records: [{ id: 0 }], primaryKey: 'id' });

    expect(grid.columns[0]?.key).toBe(0);
  });

  it('rejects two records sharing a key', () => {
    expect(errorCode(() => build({ records: [{ ref: 'A' }, { ref: 'A' }] }))).toBe('duplicate-record-key');
  });

  it('rejects keys that only differ by type, since they collide once rendered', () => {
    const run = () => createGrid({ fields: [], records: [{ id: 1 }, { id: '1' }], primaryKey: 'id' });

    expect(errorCode(run)).toBe('duplicate-record-key');
  });

  it.each([undefined, null, '', Number.NaN, {}])('rejects %o as a record key', (ref) => {
    const run = () => createGrid({ fields: [], records: [{ ref }], primaryKey: 'ref' });

    expect(errorCode(run)).toBe('invalid-record-key');
  });

  it('rejects two fields sharing an id', () => {
    expect(errorCode(() => build({ fields: [{ id: 'flow' }, { id: 'flow' }] }))).toBe('duplicate-field-id');
  });
});

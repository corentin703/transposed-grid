export type RecordKey = string | number;

export interface Field {
  /** Name of the record property shown on this row. */
  id: string;
  label?: string;
}

export interface GridOptions<T extends object> {
  fields: readonly Field[];
  records: readonly T[];
  /** Name of the record property that identifies a record. */
  primaryKey: keyof T & string;
}

export interface Column<T> {
  key: RecordKey;
  record: T;
}

export interface Cell {
  /** Key of the record (column) the cell belongs to. */
  key: RecordKey;
  value: unknown;
}

export interface Row {
  field: Field;
  label: string;
  cells: Cell[];
}

export interface Grid<T> {
  columns: Column<T>[];
  rows: Row[];
}

export type GridErrorCode = 'duplicate-field-id' | 'duplicate-record-key' | 'invalid-record-key';

export class GridError extends Error {
  constructor(
    readonly code: GridErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'GridError';
  }
}

export function createGrid<T extends object>({ fields, records, primaryKey }: GridOptions<T>): Grid<T> {
  const fieldIds = new Set<string>();
  for (const { id } of fields) {
    if (fieldIds.has(id)) throw new GridError('duplicate-field-id', `Duplicate field id: ${id}`);
    fieldIds.add(id);
  }

  // Compared as strings: 1 and '1' would collide as rendering keys.
  const recordKeys = new Set<string>();
  const columns = records.map((record) => {
    const key: unknown = record[primaryKey];
    if (!isRecordKey(key)) {
      throw new GridError('invalid-record-key', `Missing or invalid "${primaryKey}" on a record`);
    }
    if (recordKeys.has(String(key))) throw new GridError('duplicate-record-key', `Duplicate record key: ${key}`);
    recordKeys.add(String(key));
    return { key, record };
  });

  const rows = fields.map((field) => ({
    field,
    label: field.label ?? field.id,
    cells: columns.map(({ key, record }) => ({ key, value: (record as Record<string, unknown>)[field.id] })),
  }));

  return { columns, rows };
}

function isRecordKey(value: unknown): value is RecordKey {
  return (typeof value === 'string' && value !== '') || Number.isFinite(value);
}

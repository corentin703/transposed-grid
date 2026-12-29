import { GridError } from './errors.js';
import type { RecordKey, Row } from './types.js';

export function readKeys<T extends object>(items: readonly T[], primaryKey: string): RecordKey[] {
  if (!primaryKey) throw new GridError('missing-primary-key', 'The primaryKey option is required');

  // Compared as strings: 1 and '1' would collide as rendering keys.
  const seen = new Set<string>();
  return items.map((item) => {
    const key = (item as Record<string, unknown>)[primaryKey];
    if (!isRecordKey(key)) throw new GridError('invalid-record-key', `Missing or invalid "${primaryKey}" on an item`);
    if (seen.has(String(key))) throw new GridError('duplicate-record-key', `Duplicate item key: ${key}`);
    seen.add(String(key));
    return key;
  });
}

export function readRows(
  rows: readonly Row[] | undefined,
  firstItem: object | undefined,
  hidden?: string,
): readonly Row[] {
  const inferred = Object.keys(firstItem ?? {}).filter((dataField) => dataField !== hidden);
  const all: readonly Row[] = rows ?? inferred.map((dataField) => ({ dataField }));
  const seen = new Set<string>();
  for (const { dataField } of all) {
    if (seen.has(dataField)) throw new GridError('duplicate-data-field', `Duplicate dataField: ${dataField}`);
    seen.add(dataField);
  }
  return all.filter((row) => row.visible !== false);
}

function isRecordKey(value: unknown): value is RecordKey {
  return (typeof value === 'string' && value !== '') || Number.isFinite(value);
}

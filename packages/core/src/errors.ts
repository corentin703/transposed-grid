export type GridErrorCode =
  | 'missing-primary-key'
  | 'invalid-record-key'
  | 'duplicate-record-key'
  | 'duplicate-data-field';

export class GridError extends Error {
  constructor(
    readonly code: GridErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'GridError';
  }
}

import { GridError, type GridErrorCode, type GridViewport } from './index.js';

/** Large enough to show every row and column of the small fixtures. */
export const HUGE: GridViewport = { scrollLeft: 0, scrollTop: 0, width: 100_000, height: 100_000 };

export const errorCode = (run: () => unknown): GridErrorCode | undefined => {
  try {
    run();
  } catch (error) {
    if (error instanceof GridError) return error.code;
    throw error;
  }
  return undefined;
};

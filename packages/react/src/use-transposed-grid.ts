import {
  canvasAttributes,
  cellAttributes,
  createTransposedGrid,
  headerAttributes,
  rowAttributes,
  viewportAttributes,
  type ElementAttributes,
  type GridOptions,
  type WindowColumn,
  type WindowRow,
} from '@transposed-grid/core';
import { observeViewport } from '@transposed-grid/core/dom';
import { useCallback, useEffect, useState, useSyncExternalStore, type HTMLAttributes } from 'react';

export type UseTransposedGridOptions<T extends object> = GridOptions<T> & {
  /** Set to false to remove the class on every other column. */
  striped?: boolean;
};

export type GridElementProps = HTMLAttributes<HTMLDivElement>;

// Core styles use camelCase names, which is what React expects.
const toProps = (attributes: ElementAttributes) => attributes as GridElementProps;

export function useTransposedGrid<T extends object>(options: UseTransposedGridOptions<T>) {
  const [grid] = useState(() => createTransposedGrid<T>(options));
  // Options are applied while rendering, without notifying: items built again at each render would
  // otherwise render forever. The window read just below already reflects them.
  const [applying] = useState(() => ({ options: false }));
  const subscribe = useCallback(
    (listener: () => void) => grid.subscribe(() => void (applying.options || listener())),
    [grid, applying],
  );
  applying.options = true;
  try {
    grid.setOptions(options);
  } finally {
    applying.options = false;
  }
  const window = useSyncExternalStore(subscribe, grid.getWindow, grid.getWindow);
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);

  useEffect(() => (viewport ? observeViewport(viewport, grid) : undefined), [viewport, grid]);

  return {
    visibleRows: window.rows,
    visibleColumns: window.columns,
    toggleGroup: grid.toggleGroup,
    toggleSort: grid.toggleSort,
    viewportProps: () => ({ ...toProps(viewportAttributes(window)), ref: setViewport }),
    canvasProps: () => toProps(canvasAttributes(window)),
    rowProps: (row: WindowRow) => toProps(rowAttributes(window, row)),
    headerProps: (row: WindowRow) => toProps(headerAttributes(window, row)),
    cellProps: (row: WindowRow, column: WindowColumn<T>) => toProps(cellAttributes(row, column, options.striped ?? true)),
  };
}

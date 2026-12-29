import { computed, effect, signal, untracked, type Signal } from '@angular/core';
import {
  createTransposedGrid,
  type EditionResult,
  type GridOptions,
  type GridWindow,
  type RecordKey,
  type TransposedGrid,
  type WindowColumn,
  type WindowRow,
} from '@transposed-grid/core';
import { observeViewport, type EditorActions } from '@transposed-grid/core/dom';

export type InjectTransposedGridOptions<T extends object> = GridOptions<T> & {
  /** Set to false to remove the class on every other column. */
  striped?: boolean;
};

/** What the directives need, whatever the item type. */
export interface GridHandle extends EditorActions {
  readonly window: Signal<GridWindow<unknown>>;
  readonly striped: () => boolean;
  /** Starts observing the scrolling element. Returns how to stop. */
  attach(element: HTMLElement): () => void;
  activate(key: RecordKey, action: 'click' | 'doubleClick', dataField?: string): void;
}

export interface AngularTransposedGrid<T extends object> extends GridHandle {
  readonly window: Signal<GridWindow<T>>;
  readonly visibleRows: Signal<WindowRow[]>;
  readonly visibleColumns: Signal<WindowColumn<T>[]>;
  toggleGroup(name: string): void;
  toggleSort(dataField: string): void;
  toggleSelection(key: RecordKey, selected?: boolean): void;
  selectAll(selected: boolean): void;
  startEdit(key: RecordKey, dataField: string): boolean;
  saveEdit(): boolean;
  cancelEdit(): void;
  getChanges(): EditionResult<T> | undefined;
}

const EMPTY: GridWindow<never> = {
  rows: [],
  columns: [],
  totalWidth: 0,
  totalHeight: 0,
  headerWidth: 0,
  headerResizable: false,
  rowCount: 0,
  columnCount: 0,
};

/** Call in an injection context. The options function is re-run when the signals it reads change. */
export function injectTransposedGrid<T extends object>(
  options: () => InjectTransposedGridOptions<T>,
): AngularTransposedGrid<T> {
  const window = signal<GridWindow<T>>(EMPTY);
  let grid: TransposedGrid<T> | undefined;
  const striped = signal(true);
  let element: HTMLElement | undefined;
  let disconnect: (() => void) | undefined;

  const connect = () => {
    if (grid && element && !disconnect) disconnect = observeViewport(element, grid);
  };

  // An effect, not an eager call: required inputs are not readable yet at construction.
  effect(() => {
    const next = options();
    untracked(() => {
      striped.set(next.striped ?? true);
      if (grid) {
        grid.setOptions(next);
      } else {
        const created = createTransposedGrid<T>(next);
        created.subscribe(() => window.set(created.getWindow()));
        grid = created;
        connect();
      }
      window.set(grid.getWindow());
    });
  });

  return {
    window,
    visibleRows: computed(() => window().rows),
    visibleColumns: computed(() => window().columns),
    striped: striped.asReadonly(),
    toggleGroup: (name) => grid?.toggleGroup(name),
    toggleSort: (dataField) => grid?.toggleSort(dataField),
    toggleSelection: (key, selected) => grid?.toggleSelection(key, selected),
    selectAll: (selected) => grid?.selectAll(selected),
    activate: (key, action, dataField) => grid?.activate(key, action, dataField),
    startEdit: (key, dataField) => grid?.startEdit(key, dataField) ?? false,
    setEditValue: (value) => grid?.setEditValue(value),
    commitEdit: () => grid?.commitEdit() ?? false,
    revertEdit: () => grid?.revertEdit(),
    undoEdit: () => grid?.undoEdit(),
    editNext: (step) => grid?.editNext(step) ?? false,
    saveEdit: () => grid?.saveEdit() ?? false,
    cancelEdit: () => grid?.cancelEdit(),
    getChanges: () => grid?.getChanges(),
    attach(target) {
      element = target;
      connect();
      return () => {
        disconnect?.();
        disconnect = undefined;
        element = undefined;
      };
    },
  };
}

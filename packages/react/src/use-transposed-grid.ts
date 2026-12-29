import {
  canvasAttributes,
  cellAttributes,
  createTransposedGrid,
  type EditionResult,
  type RecordKey,
  editorAttributes,
  headerAttributes,
  rowAttributes,
  viewportAttributes,
  type ElementAttributes,
  type GridOptions,
  type WindowColumn,
  type WindowRow,
} from 'transposed-grid-core';
import { fillEditor, handleEditorKey, isControl, observeViewport, readEditor } from 'transposed-grid-core/dom';
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

export type UseTransposedGridOptions<T extends object> = GridOptions<T> & {
  /** Set to false to remove the class on every other column. */
  striped?: boolean;
};

export type GridElementProps = HTMLAttributes<HTMLDivElement>;

// Core styles use camelCase names, which is what React expects.
const toProps = (attributes: ElementAttributes) => attributes as GridElementProps;

/** Written out rather than inferred: the published types must not depend on the version of React they were built with. */
export interface ReactTransposedGrid<T extends object> {
  visibleRows: WindowRow[];
  visibleColumns: WindowColumn<T>[];
  toggleGroup(name: string): void;
  toggleSort(dataField: string): void;
  toggleSelection(key: RecordKey, selected?: boolean): void;
  selectAll(selected: boolean): void;
  startEdit(key: RecordKey, dataField: string): boolean;
  saveEdit(): boolean;
  cancelEdit(): void;
  getChanges(): EditionResult<T>;
  editorProps(row: WindowRow, column: WindowColumn<T>): ComponentPropsWithRef<'input'> & { key: number };
  viewportProps(): GridElementProps & { ref: (element: HTMLDivElement | null) => void };
  canvasProps(): GridElementProps;
  rowProps(row: WindowRow): GridElementProps;
  headerProps(row: WindowRow): GridElementProps;
  cellProps(row: WindowRow, column: WindowColumn<T>): GridElementProps;
}

export function useTransposedGrid<T extends object>(options: UseTransposedGridOptions<T>): ReactTransposedGrid<T> {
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
    toggleSelection: grid.toggleSelection,
    selectAll: grid.selectAll,
    startEdit: grid.startEdit,
    saveEdit: grid.saveEdit,
    cancelEdit: grid.cancelEdit,
    getChanges: grid.getChanges,
    editorProps: (row, column) => ({
      ...(editorAttributes(row, column) as ComponentPropsWithRef<'input'>),
      key: column.editing?.revision ?? 0,
      type: column.editing?.type,
      ref: (input: HTMLInputElement | null) => {
        if (input && column.editing) fillEditor(input, column.editing);
      },
      onInput: (event) => grid.setEditValue(readEditor(event.currentTarget)),
      onKeyDown: (event: KeyboardEvent) => handleEditorKey(event.nativeEvent, grid),
    }),
    viewportProps: () => ({ ...toProps(viewportAttributes(window)), ref: setViewport }),
    canvasProps: () => toProps(canvasAttributes(window)),
    rowProps: (row: WindowRow) => toProps(rowAttributes(window, row)),
    headerProps: (row: WindowRow) => toProps(headerAttributes(window, row)),
    cellProps: (row, column) => {
      const props = toProps(cellAttributes(row, column, options.striped ?? true));
      if (column.selected === undefined && !options.editing) return props;

      const activate = (action: 'click' | 'doubleClick') => (event: MouseEvent) => {
        if (!isControl(event.target, event.currentTarget)) grid.activate(column.key, action, row.dataField);
      };
      return { ...props, onClick: activate('click'), onDoubleClick: activate('doubleClick') };
    },
  };
}

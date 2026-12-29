import type { TransposedGrid } from './types.js';

export type ResizeGrid = Pick<TransposedGrid<object>, 'setColumnWidth' | 'getWindow'>;

/** How close to the right edge of a column the pointer must be, in pixels. */
const GRIP = 6;
const STEP = 16;

const atEdge = (event: MouseEvent) => {
  const cell = (event.target as Element).closest<HTMLElement>('[data-resizable]');
  return cell && cell.getBoundingClientRect().right - event.clientX <= GRIP ? cell : undefined;
};

const currentWidth = (grid: ResizeGrid, key: string | undefined) => {
  const window = grid.getWindow();
  return key === undefined ? window.headerWidth : window.columns.find((column) => String(column.key) === key)?.width;
};

const keyOf = (cell: Element) => cell.getAttribute('data-primary-key') ?? undefined;

/** Widens or narrows the column of a cell by one step. False when it cannot be resized. */
export function stepWidth(grid: ResizeGrid, cell: Element, direction: 1 | -1): boolean {
  if (!cell.hasAttribute('data-resizable')) return false;
  const width = currentWidth(grid, keyOf(cell));
  if (width !== undefined) grid.setColumnWidth(keyOf(cell), width + direction * STEP);
  return true;
}

/** Dragging the right edge of a column resizes it. Returns how to stop. */
export function handleResize(element: HTMLElement, grid: ResizeGrid): () => void {
  const document = element.ownerDocument;
  let stopDrag: (() => void) | undefined;

  const hover = (event: MouseEvent) => {
    element.style.cursor = atEdge(event) ? 'col-resize' : '';
  };

  const down = (event: MouseEvent) => {
    const cell = event.button === 0 ? atEdge(event) : undefined;
    if (!cell) return;
    const key = keyOf(cell);
    const from = currentWidth(grid, key);
    if (from === undefined) return;
    // No text selection while dragging.
    event.preventDefault();
    const start = event.clientX;

    const drag = (move: MouseEvent) => grid.setColumnWidth(key, from + move.clientX - start);
    const swallow = (click: Event) => click.stopPropagation();
    const up = () => {
      stopDrag?.();
      // The click ending a drag is not a click on the item.
      element.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => element.removeEventListener('click', swallow, { capture: true }));
    };
    stopDrag = () => {
      document.removeEventListener('pointermove', drag);
      document.removeEventListener('pointerup', up);
    };
    document.addEventListener('pointermove', drag);
    document.addEventListener('pointerup', up);
  };

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', hover);

  return () => {
    stopDrag?.();
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', hover);
  };
}

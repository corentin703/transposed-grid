import { stepWidth, type ResizeGrid } from './resize.js';
import type { CellPosition, GridMove, TransposedGrid, WindowRow } from './types.js';

export type KeyboardGrid = Pick<
  TransposedGrid<object>,
  'navigate' | 'keepRow' | 'getWindow' | 'startEdit' | 'toggleSelection'
>;

const CELLS = '[role="gridcell"], [role="rowheader"]';
const CONTROLS = 'a[href], button, input, select, textarea, summary';

const MOVES: Record<string, GridMove> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'home',
  End: 'end',
  PageUp: 'pageUp',
  PageDown: 'pageDown',
};

export function rowId(target: EventTarget | null): string | undefined {
  const row = target instanceof Element ? target.closest<HTMLElement>('[role="row"]') : null;
  if (!row) return undefined;
  const { dataField, groupName, selection } = row.dataset;
  if (dataField !== undefined) return `field:${dataField}`;
  if (groupName !== undefined) return `group:${groupName}`;
  return selection === 'bottom' ? 'selection:bottom' : 'selection';
}

const isEditing = (cell: Element) => cell.classList.contains('cell-editing');

/**
 * The grid pattern of ARIA: one tab stop, arrows between cells, controls inside cells reached with Enter or F2.
 * Renderers have nothing to do. Returns how to stop.
 */
export function handleKeyboard(element: HTMLElement, grid: KeyboardGrid & Partial<ResizeGrid>): () => void {
  let active: CellPosition | undefined;
  /** Set while the focus belongs to a cell that may not be rendered. */
  let owed = false;
  /** Enter, F2 or Space pressed before its cell was rendered. */
  let pending: string | undefined;

  const positionOf = (cell: Element): CellPosition | undefined => {
    const row = rowId(cell);
    if (!row) return undefined;
    const key = cell.getAttribute('data-primary-key');
    return key === null ? { row } : { row, column: key };
  };

  const find = (position: CellPosition) =>
    [...element.querySelectorAll<HTMLElement>(CELLS)].find((cell) => {
      if (rowId(cell) !== position.row) return false;
      const key = cell.getAttribute('data-primary-key');
      // A group has no cell under an item: its header stands for it.
      if (position.column === undefined || position.row.startsWith('group:')) return key === null;
      return key === String(position.column);
    });

  /** Scrolls so that the cell is not hidden under the row headers or the pinned rows. */
  const reveal = (cell: HTMLElement) => {
    const view = element.getBoundingClientRect();
    const box = cell.getBoundingClientRect();
    if (cell.getAttribute('role') === 'gridcell') {
      const left = view.left + grid.getWindow().headerWidth;
      if (box.left < left) element.scrollLeft -= left - box.left;
      else if (box.right > view.right) element.scrollLeft += box.right - view.right;
    }
    const atBottom = (row: WindowRow) => row.kind === 'selection' && row.edge === 'bottom';
    const atTop = (row: WindowRow) => (row.pinned && !atBottom(row)) || row.stuckAt !== undefined;
    const { rows } = grid.getWindow();
    if (rows.some((row) => (atTop(row) || atBottom(row)) && row.id === rowId(cell))) return;
    const covered = (by: (row: WindowRow) => boolean) => rows.reduce((sum, row) => sum + (by(row) ? row.height : 0), 0);
    const [top, bottom] = [view.top + covered(atTop), view.bottom - covered(atBottom)];
    if (box.top < top) element.scrollTop -= top - box.top;
    else if (box.bottom > bottom) element.scrollTop += box.bottom - bottom;
  };

  /** One cell carries the tab stop; nothing else in the grid is tabbable. */
  const arrange = () => {
    const current = active && find(active);
    const stop = current ?? element.querySelector<HTMLElement>('[role="gridcell"]');
    for (const cell of element.querySelectorAll<HTMLElement>(CELLS)) {
      cell.tabIndex = cell === stop ? 0 : -1;
      if (!isEditing(cell)) for (const control of cell.querySelectorAll<HTMLElement>(CONTROLS)) control.tabIndex = -1;
    }
    // Until there is a cell to reach, the scrolling area itself must be.
    element.tabIndex = stop ? -1 : 0;

    // A renderer replaced the focused element, or the cell had yet to be rendered.
    const lost = !element.ownerDocument.activeElement || element.ownerDocument.activeElement === element.ownerDocument.body;
    if (owed && current && (lost || element.ownerDocument.activeElement === element)) {
      current.focus();
      reveal(current);
      const key = pending;
      pending = undefined;
      if (key) act(current, key);
    }
  };

  const goTo = (position: CellPosition) => {
    active = position;
    owed = true;
    pending = undefined;
    grid.keepRow(position.row, position.column);
    const cell = find(position);
    if (cell) {
      cell.focus();
      reveal(cell);
    } else {
      element.focus();
    }
    arrange();
  };

  const focusIn = (event: FocusEvent) => {
    const cell = (event.target as Element).closest(CELLS);
    if (!cell) return;
    owed = true;
    const position = positionOf(cell);
    if (!position) return;
    // On a group header, the item the user was on is remembered.
    if (position.row.startsWith('group:')) position.column = active?.column;
    active = position;
    grid.keepRow(position.row, position.column);
    arrange();
  };

  const focusOut = (event: FocusEvent) => {
    // Without a new owner, the focused element may just have been removed.
    if (event.relatedTarget && !element.contains(event.relatedTarget as Node)) owed = false;
  };

  const outside = (event: Event) => {
    if (!element.contains(event.target as Node)) owed = false;
  };

  const act = (cell: HTMLElement, key: string) => {
    const position = positionOf(cell);
    if (!position) return;
    const control = cell.querySelector<HTMLElement>(CONTROLS);
    if (key === ' ') {
      const box = cell.querySelector<HTMLInputElement>('input[type="checkbox"]');
      if (box) box.click();
      else if (position.column !== undefined) grid.toggleSelection(position.column);
      return;
    }
    const field = position.row.startsWith('field:') ? position.row.slice('field:'.length) : undefined;
    if (field !== undefined && position.column !== undefined && grid.startEdit(position.column, field)) return;
    if (!control) return;
    if (key === 'F2') control.focus();
    else control.click();
  };

  const keyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    // While the cell just asked for is being rendered, the grid holds the focus on its behalf.
    const waiting = target === element && owed && active !== undefined;
    if (!waiting && !target.matches(CELLS)) {
      // Escape leaves a control of a cell; editors handle their own keys.
      const cell = target.closest<HTMLElement>(CELLS);
      if (event.key === 'Escape' && cell && !isEditing(cell)) cell.focus();
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2' || event.key === ' ') {
      event.preventDefault();
      if (waiting) pending = event.key;
      else act(target, event.key);
      return;
    }
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && grid.setColumnWidth) {
      // Only swallowed when used: elsewhere Alt and an arrow go back in history.
      if (stepWidth(grid as ResizeGrid, target, event.key === 'ArrowRight' ? 1 : -1)) event.preventDefault();
      return;
    }
    let direction = MOVES[event.key];
    if (!direction || event.altKey || event.shiftKey) return;
    if (event.ctrlKey || event.metaKey) {
      if (direction === 'home') direction = 'first';
      else if (direction === 'end') direction = 'last';
      else return;
    }
    event.preventDefault();
    const position = waiting ? { ...(active as CellPosition) } : positionOf(target);
    if (!position) return;
    if (position.row.startsWith('group:') && active?.column !== undefined) position.column = active.column;
    const page = Math.max(1, Math.floor(element.clientHeight / (target.offsetHeight || 32)) - 1);
    const next = grid.navigate(position, direction, page);
    if (next) goTo(next);
  };

  element.addEventListener('focusin', focusIn);
  element.addEventListener('focusout', focusOut);
  element.addEventListener('keydown', keyDown);
  element.ownerDocument.addEventListener('pointerdown', outside);
  const observer = new MutationObserver(arrange);
  observer.observe(element, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-primary-key', 'data-data-field', 'data-group-name'],
  });
  arrange();

  return () => {
    element.removeEventListener('focusin', focusIn);
    element.removeEventListener('focusout', focusOut);
    element.removeEventListener('keydown', keyDown);
    element.ownerDocument.removeEventListener('pointerdown', outside);
    observer.disconnect();
  };
}

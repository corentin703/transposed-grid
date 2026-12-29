import type { ElementAttributes } from './attributes.js';
import type { GridViewport } from './types.js';

// What was set last time, so that the classes and styles of the host page are left alone.
const applied = new WeakMap<HTMLElement, { classes: string[]; styles: string[] }>();

export function applyAttributes(element: HTMLElement, attributes: ElementAttributes): void {
  const { className, style, tabIndex, ...rest } = attributes;
  const previous = applied.get(element) ?? { classes: [], styles: [] };
  const next = { ...previous };

  if (className !== undefined) {
    next.classes = className.split(' ');
    element.classList.remove(...previous.classes.filter((name) => !next.classes.includes(name)));
    element.classList.add(...next.classes);
  }
  if (tabIndex !== undefined) element.tabIndex = tabIndex;
  if (style) {
    next.styles = Object.keys(style);
    const properties = element.style as unknown as Record<string, string>;
    // A row that stops being pinned must lose its old offsets.
    for (const name of previous.styles) if (!(name in style)) properties[name] = '';
    Object.assign(properties, style);
  }
  for (const [name, value] of Object.entries(rest)) {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, String(value));
  }
  applied.set(element, next);
}

/** Whether a click was meant for a control inside the cell, not for the cell itself. */
export function isControl(target: EventTarget | null, cell: EventTarget | null): boolean {
  const control = target instanceof Element && target.closest('a, button, input, select, textarea, label, summary');
  return Boolean(control) && control !== cell && (cell as Element).contains(control as Element);
}

function rowId(target: EventTarget | null): string | undefined {
  const row = target instanceof Element ? target.closest<HTMLElement>('[role="row"]') : null;
  if (!row) return undefined;
  const { dataField, groupName } = row.dataset;
  return dataField !== undefined ? `field:${dataField}` : `group:${groupName}`;
}

/**
 * Feeds the grid with the size and scroll position of its scrolling element, and with the row holding the focus.
 * Returns how to stop.
 */
export function observeViewport(
  element: HTMLElement,
  grid: { setViewport(viewport: GridViewport): void; keepRow?(id: string | undefined): void },
): () => void {
  const measure = () =>
    grid.setViewport({
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
      width: element.clientWidth,
      height: element.clientHeight,
    });

  const focus = (event: FocusEvent) => grid.keepRow?.(rowId(event.target));
  const blur = (event: FocusEvent) => {
    if (!element.contains(event.relatedTarget as Node | null)) grid.keepRow?.(undefined);
  };
  element.addEventListener('focusin', focus);
  element.addEventListener('focusout', blur);
  element.addEventListener('scroll', measure, { passive: true });
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
  observer?.observe(element);
  measure();

  return () => {
    element.removeEventListener('focusin', focus);
    element.removeEventListener('focusout', blur);
    element.removeEventListener('scroll', measure);
    observer?.disconnect();
  };
}

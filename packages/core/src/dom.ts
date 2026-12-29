import type { ElementAttributes } from './attributes.js';
import type { GridViewport } from './types.js';

export function applyAttributes(element: HTMLElement, attributes: ElementAttributes): void {
  const { className, style, tabIndex, ...rest } = attributes;
  if (className !== undefined) element.className = className;
  if (tabIndex !== undefined) element.tabIndex = tabIndex;
  if (style) {
    // Reset first: a row that stops being pinned must lose its old offsets.
    element.style.cssText = '';
    Object.assign(element.style, style);
  }
  for (const [name, value] of Object.entries(rest)) {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, String(value));
  }
}

/** Feeds the grid with the size and scroll position of its scrolling element. Returns how to stop. */
export function observeViewport(
  element: HTMLElement,
  grid: { setViewport(viewport: GridViewport): void },
): () => void {
  const measure = () =>
    grid.setViewport({
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
      width: element.clientWidth,
      height: element.clientHeight,
    });

  element.addEventListener('scroll', measure, { passive: true });
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
  observer?.observe(element);
  measure();

  return () => {
    element.removeEventListener('scroll', measure);
    observer?.disconnect();
  };
}

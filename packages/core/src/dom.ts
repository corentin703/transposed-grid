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

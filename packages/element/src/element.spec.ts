// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { defineCustomElements, type TransposedGridElement } from './index.js';

const size = { width: 800, height: 400 };
let resize: () => void = () => {};

beforeAll(() => {
  // jsdom has no layout: give every element the size under test.
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => size.width });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => size.height });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  document.body.replaceChildren();
  Object.assign(size, { width: 800, height: 400 });
});

const items = [
  { ref: 'A', name: '<img src=x onerror=alert(1)>' },
  { ref: 'B', name: 'Pump B' },
];

const mount = async (properties: Partial<TransposedGridElement> = {}) => {
  const element = document.createElement('transposed-grid') as TransposedGridElement;
  Object.assign(element, { items, primaryKey: 'ref', rows: [{ dataField: 'name', caption: 'Name' }], ...properties });
  document.body.append(element);
  defineCustomElements();
  await element.redraw();
  return element;
};
const texts = (element: Element, selector: string) =>
  [...element.querySelectorAll(selector)].map((node) => node.textContent);

describe('<transposed-grid>', () => {
  // Must stay first: the element is not registered yet.
  it('keeps the properties set before the element is registered', async () => {
    const element = await mount();

    expect(texts(element, '.cell_header')).toEqual(['Name']);
  });

  it('shows values as text, never as markup', async () => {
    const element = await mount();

    expect(element.querySelector('img')).toBeNull();
    expect(texts(element, '.cell_record')).toEqual([items[0]!.name, 'Pump B']);
  });

  it('exposes the grid to assistive technology', async () => {
    const element = await mount();

    expect(element.querySelector('[role="grid"]')?.getAttribute('aria-colcount')).toBe('3');
    expect(element.querySelector('[role="row"]')?.getAttribute('aria-rowindex')).toBe('1');
  });

  it('renders once the hidden container gets a size', async () => {
    Object.assign(size, { width: 0, height: 0 });
    const element = await mount();
    expect(element.querySelector('.cell_record')).toBeNull();

    Object.assign(size, { width: 800, height: 400 });
    resize();

    expect(element.querySelectorAll('.cell_record')).toHaveLength(2);
  });

  it('follows new items', async () => {
    const element = await mount();
    element.items = [{ ref: 'C', name: 'Pump C' }];
    await element.redraw();

    expect(texts(element, '.cell_record')).toEqual(['Pump C']);
  });

  it('toggles a group from its header and announces it', async () => {
    const element = await mount({
      rows: [{ dataField: 'name', group: 'g' }],
      groups: [{ name: 'g', caption: 'General', collapsed: false }],
    });
    const toggled = vi.fn();
    element.addEventListener('groupToggled', (event) => toggled((event as CustomEvent).detail.collapsed));
    element.querySelector<HTMLButtonElement>('.group_header button')!.click();

    expect(toggled).toHaveBeenCalledWith(true);
    expect(element.querySelector('.cell_record')).toBeNull();
    expect(element.querySelector('.group_header button')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('announces each rendering', async () => {
    const element = await mount();
    const rendered = vi.fn();
    element.addEventListener('contentRendered', rendered);
    await element.redraw();

    expect(rendered).toHaveBeenCalled();
  });

  it('reports invalid data without breaking the page', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const element = await mount({ items: [{ ref: 'A' }, { ref: 'A' }] });

    expect(report).toHaveBeenCalledWith(expect.objectContaining({ code: 'duplicate-record-key' }));
    expect(element.querySelector('.cell_record')).toBeNull();
    report.mockRestore();
  });

  it('stops listening once removed, and listens again once back', async () => {
    const element = await mount();
    const viewport = element.querySelector<HTMLElement>('[role="grid"]')!;
    const removed = vi.spyOn(viewport, 'removeEventListener');
    element.remove();
    expect(removed).toHaveBeenCalledWith('scroll', expect.any(Function));

    document.body.append(element);
    expect(element.querySelectorAll('[role="grid"]')).toHaveLength(1);
  });
});

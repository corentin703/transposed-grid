// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// The built package: what an application would load.
import { defineCustomElements } from '../../../dist/components/index.js';
import type { Components } from '../../components.js';
import type { Row } from '../../types.js';

type TransposedGridElement = HTMLElement & Components.TransposedGrid;
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'transposed-grid.css'), 'utf8');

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

    await vi.waitFor(() => expect(element.querySelectorAll('.cell_record')).toHaveLength(2));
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
    await vi.waitFor(() => expect(element.querySelector('.cell_record')).toBeNull());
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
  it('keeps the focused row while scrolling away from it', async () => {
    const rows = Array.from({ length: 100 }, (_, i) => ({ dataField: `f${i}`, group: `g${Math.floor(i / 10)}` }));
    const groups = Array.from({ length: 10 }, (_, i) => ({ name: `g${i}`, collapsed: false }));
    const element = await mount({ rows, groups });
    const viewport = element.querySelector<HTMLElement>('[role="grid"]')!;
    const button = element.querySelector<HTMLButtonElement>('.group_header button')!;
    button.focus();
    viewport.scrollTop = 2000;
    viewport.dispatchEvent(new Event('scroll'));

    expect(document.activeElement).toBe(button);
  });

  it('accepts the plain attributes of the previous component', async () => {
    const element = document.createElement('transposed-grid') as TransposedGridElement;
    element.setAttribute('primary-key', 'ref');
    element.setAttribute('height', '250px');
    element.setAttribute('striped', 'false');
    element.setAttribute('table-class', 'mine');
    element.items = items;
    document.body.append(element);
    await element.redraw();

    expect(element.querySelectorAll('.cell_record')).toHaveLength(4);
    expect(element.querySelector('.cell-striped')).toBeNull();
    expect(element.style.height).toBe('250px');
    expect(element.querySelector('[role="grid"]')!.classList).toContain('mine');
  });

  it('names the grid after its own label', async () => {
    const element = document.createElement('transposed-grid') as TransposedGridElement;
    element.setAttribute('aria-label', 'Pumps');
    Object.assign(element, { items, primaryKey: 'ref' });
    document.body.append(element);
    await element.redraw();

    expect(element.querySelector('[role="grid"]')!.getAttribute('aria-label')).toBe('Pumps');
  });

  it('renders once per change, and not at all for an unchanged value', async () => {
    const element = await mount();
    // Bounded: without the fix this handler loops on microtasks and freezes the page.
    let reassignments = 0;
    const rendered = vi.fn(() => {
      const same = element.items;
      if (reassignments++ < 100) element.items = same;
    });
    element.addEventListener('contentRendered', rendered);
    element.items = [{ ref: 'C', name: 'Pump C' }];
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(rendered).toHaveBeenCalledTimes(1);
  });

  it('still reads the previous theme variables', () => {
    const variables = [
      'striped-color', 'hover-color', 'hover-bg', 'header-border-color', 'header-font-family', 'header-font-size',
      'header-line-height', 'header-letter-spacing', 'header-text-decoration', 'header-text-transform',
      'group-header-padding', 'group-header-font-family',
    ];

    expect(variables.filter((name) => !css.includes(`var(--transposed-table-${name},`))).toEqual([]);
  });
  describe('sorting', () => {
    const unsorted = [
      { ref: 'A', flow: 2 },
      { ref: 'B', flow: 1 },
    ];
    const rows = [{ dataField: 'flow', caption: 'Flow', allowSorting: true }];
    const sortButton = (element: Element) => element.querySelector<HTMLButtonElement>('.cell_header button')!;

    it('sorts from the header', async () => {
      const element = await mount({ items: unsorted, rows });
      sortButton(element).click();

      await vi.waitFor(() => expect(texts(element, '.cell_record')).toEqual(['1', '2']));
      expect(element.querySelector('[role="rowheader"]')!.getAttribute('aria-sort')).toBe('ascending');
    });

    it('lets headerClick cancel the sort', async () => {
      const element = await mount({ items: unsorted, rows });
      const clicked = vi.fn((event: Event) => event.preventDefault());
      element.addEventListener('headerClick', clicked);
      sortButton(element).click();
      await element.redraw();

      expect((clicked.mock.calls[0]![0] as CustomEvent).detail.row).toBe(rows[0]);
      expect(texts(element, '.cell_record')).toEqual(['2', '1']);
    });

    it('offers no button on a row that cannot be sorted', async () => {
      const element = await mount({ items: unsorted, rows: [{ dataField: 'flow' }] });

      expect(element.querySelector('.cell_header button')).toBeNull();
    });
  });
  it('compares the items to a reference', async () => {
    const element = await mount({ comparison: { reference: 'B' } });
    expect(texts(element, '.cell-reference')).toEqual(['Pump B']);
    expect(element.querySelector('.cell-different')!.getAttribute('aria-description')).toBe('Differs from the reference');

    element.comparison = undefined;
    await vi.waitFor(() => expect(element.querySelector('.cell-reference')).toBeNull());
    expect(element.querySelector('[aria-description]')).toBeNull();
  });
  describe('selection', () => {
    const boxes = (element: Element) => [...element.querySelectorAll<HTMLInputElement>('.selection input')];
    const open = (more = {}) => mount({ selection: { mode: 'multiple' }, ...more });

    it('selects from the checkboxes and announces it', async () => {
      const element = await open();
      const changed = vi.fn();
      element.addEventListener('itemSelectionChange', changed);
      expect(boxes(element).map((box) => box.getAttribute('aria-label'))).toEqual(['Select all', 'Select A', 'Select B']);

      boxes(element)[1]!.click();
      expect(boxes(element)[1]!.checked).toBe(true);
      await vi.waitFor(() => expect(element.querySelector('.cell-selected')).not.toBeNull());
      expect(boxes(element)[0]!.indeterminate).toBe(true);
      expect((changed.mock.calls[0]![0] as CustomEvent).detail.selectedItems).toEqual([items[0]]);
    });

    it('keeps the checkbox unchanged when the event is cancelled', async () => {
      const element = await open();
      element.addEventListener('itemSelectionChange', (event) => event.preventDefault());
      boxes(element)[1]!.click();
      await element.redraw();

      expect(boxes(element)[1]!.checked).toBe(false);
    });

    it('selects on a cell click, unless itemClick is cancelled or a control was clicked', async () => {
      const element = await open({
        rows: [{ dataField: 'name', cellTemplate: () => document.createElement('button') }],
      });
      element.querySelector<HTMLElement>('.cell_record button')!.click();
      element.addEventListener('itemClick', (event) => event.preventDefault(), { once: true });
      element.querySelector<HTMLElement>('[data-template]')!.click();
      await element.redraw();
      expect(element.querySelector('.cell-selected')).toBeNull();

      element.querySelector<HTMLElement>('[data-template]')!.click();
      await vi.waitFor(() => expect(element.querySelector('.cell-selected')).not.toBeNull());
    });

    it('draws custom checkboxes', async () => {
      const checkboxTemplate = ({ isSelected, onCheckChange }: { isSelected: boolean; onCheckChange(value: boolean): void }) => {
        const button = document.createElement('button');
        button.textContent = isSelected ? 'on' : 'off';
        button.onclick = () => onCheckChange(!isSelected);
        return button;
      };
      const element = await open({ checkboxTemplate });
      element.querySelectorAll<HTMLButtonElement>('.selection button')[2]!.click();

      await vi.waitFor(() => expect(texts(element, '.selection button')).toEqual(['off', 'off', 'on']));
    });
  });
  describe('editing', () => {
    const values = [{ ref: 'A', flow: 2 }];
    const open = (more = {}) =>
      mount({ items: values, rows: [{ dataField: 'flow', caption: 'Flow' }], editing: { allowUpdating: true }, ...more });
    const editor = (element: Element) => element.querySelector<HTMLInputElement>('.cell-editing input')!;
    const start = async (element: Element) => {
      element.querySelector<HTMLElement>('.cell_record')!.click();
      await vi.waitFor(() => expect(editor(element)).not.toBeNull());
      return editor(element);
    };
    const type = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const press = (input: Element, key: string) =>
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

    it('edits a number as a number and saves it', async () => {
      const element = await open();
      const saved = vi.fn();
      element.addEventListener('save', saved);
      const input = await start(element);
      expect([input.type, input.value, input.getAttribute('aria-label')]).toEqual(['number', '2', 'Flow of A']);

      type(input, '7');
      press(input, 'Enter');
      await vi.waitFor(() => expect(element.querySelector('.cell-updated')?.textContent).toBe('7'));
      await element.saveEdit();

      expect((saved.mock.calls[0]![0] as CustomEvent).detail.data).toEqual([{ ref: 'A', flow: 7 }]);
      expect(values[0]!.flow).toBe(2);
    });

    it('shows the message of editionValidation and stays open', async () => {
      const element = await open();
      element.addEventListener('editionValidation', (event) => {
        Object.assign((event as CustomEvent).detail, { isValid: false, message: 'Too low' });
      });
      const input = await start(element);
      type(input, '1');
      press(input, 'Enter');

      await vi.waitFor(() => expect(element.querySelector('[role="alert"]')?.textContent).toBe('Too low'));
      expect(editor(element).getAttribute('aria-invalid')).toBe('true');
    });

    it('uses the editor of the row', async () => {
      const editionCellTemplate = ({ value, onValueChange }: { value: unknown; onValueChange(v: unknown): void }) => {
        const button = document.createElement('button');
        button.textContent = `add to ${value}`;
        button.onclick = () => onValueChange(Number(value) + 1);
        return button;
      };
      const element = await open({ rows: [{ dataField: 'flow', editionCellTemplate }] });
      element.querySelector<HTMLElement>('.cell_record')!.click();
      await vi.waitFor(() => expect(element.querySelector('.cell-editing button')).not.toBeNull());
      element.querySelector<HTMLButtonElement>('.cell-editing button')!.click();
      await element.redraw();

      expect(element.querySelector('.cell-updated')).not.toBeNull();
    });
  });
  describe('keyboard', () => {
    const rows = [{ dataField: 'flow', caption: 'Flow', allowSorting: true }, { dataField: 'ref' }];
    const values = [
      { ref: 'A', flow: 2 },
      { ref: 'B', flow: 1 },
    ];
    const open = (more = {}) => mount({ items: values, rows, ...more });
    const press = (key: string, more = {}) =>
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }));
    const focused = () => document.activeElement!.textContent;
    const enter = async (element: Element) => {
      await vi.waitFor(() => expect(element.querySelector('[tabindex="0"]')).not.toBeNull());
      element.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
    };

    it('is a single tab stop, inner controls included', async () => {
      const element = await open({ selection: { mode: 'multiple' } });
      await enter(element);

      expect(element.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      expect([...element.querySelectorAll('button, input')].every((node) => node.getAttribute('tabindex') === '-1')).toBe(true);
    });

    it('moves with the arrows and acts on Enter and Space', async () => {
      const element = await open({ selection: { mode: 'multiple' }, editing: { allowUpdating: true } });
      await enter(element);
      press('ArrowDown');
      expect(focused()).toBe('2');
      press('ArrowRight');
      expect(focused()).toBe('1');
      press(' ');
      await vi.waitFor(() => expect(element.querySelector('.cell-selected')).not.toBeNull());
      press('Enter');
      await vi.waitFor(() => expect(document.activeElement!.className).toContain('cell_editor'));
    });

    it('sorts from a focused header', async () => {
      const element = await open();
      await enter(element);
      press('ArrowLeft');
      press('Enter');

      await vi.waitFor(() => expect(texts(element, '[data-data-field="flow"] .cell_record')).toEqual(['1', '2']));
    });

    it('takes the focus back when a custom editor closes', async () => {
      const cellTemplate = ({ value }: { value: unknown }) => {
        const span = document.createElement('span');
        span.textContent = String(value);
        return span;
      };
      const element = await open({ rows: [{ dataField: 'flow', cellTemplate }], editing: { allowUpdating: true } });
      await enter(element);
      press('Enter');
      await vi.waitFor(() => expect(document.activeElement!.tagName).toBe('INPUT'));
      press('Enter');

      await vi.waitFor(() => expect([document.activeElement!.getAttribute('role'), focused()]).toEqual(['gridcell', '2']));
    });
  });
  describe('toolbar', () => {
    const buttons = (element: Element) => [...element.querySelectorAll<HTMLButtonElement>('.toolbar button')];

    it('is absent unless there is something to put in it', async () => {
      const element = await mount();

      expect(element.querySelector('.toolbar')).toBeNull();
    });

    it('shows the given buttons, then save and cancel when values can be edited', async () => {
      const onClick = vi.fn();
      const element = await mount({
        toolbar: { left: [{ caption: 'Export', onClick }] },
        editing: { allowUpdating: true, texts: { save: 'Enregistrer' } },
      });
      expect(buttons(element).map((button) => button.textContent)).toEqual(['Export', 'Enregistrer', 'Cancel']);
      buttons(element)[0]!.click();

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('saves and cancels', async () => {
      const element = await mount({
        items: [{ ref: 'A', flow: 2 }],
        rows: [{ dataField: 'flow' }],
        editing: { allowUpdating: true },
      });
      const saved = vi.fn();
      element.addEventListener('save', saved);
      element.querySelector<HTMLElement>('.cell_record')!.click();
      await vi.waitFor(() => expect(element.querySelector('input')).not.toBeNull());
      const input = element.querySelector('input')!;
      input.value = '7';
      input.dispatchEvent(new Event('input'));
      buttons(element).find((button) => button.textContent === 'Save')!.click();

      expect(saved).toHaveBeenCalledOnce();
    });

    it('can be drawn by the application', async () => {
      const toolbarTemplate = ({ right }: { right?: { caption: string }[] }) => {
        const span = document.createElement('span');
        span.textContent = `custom: ${right?.map((button) => button.caption).join(',')}`;
        return span;
      };
      const element = await mount({ toolbar: { right: [{ caption: 'Help' }] }, toolbarTemplate });

      expect(element.querySelector('.toolbar')!.textContent).toBe('custom: Help');
    });
  });

  describe('pointer events', () => {
    const fire = (node: Element, type: string) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true });
      node.dispatchEvent(event);
      return event;
    };

    it('announces the hovered item once per item', async () => {
      const element = await mount();
      const hovered = vi.fn();
      element.addEventListener('itemHovering', hovered);
      const cell = element.querySelector('.cell_record')!;
      fire(cell, 'mouseenter');
      fire(cell, 'mouseenter');

      expect(hovered).toHaveBeenCalledOnce();
      expect((hovered.mock.calls[0]![0] as CustomEvent).detail.primaryKeyValue).toBe('A');
    });

    it('lets the application replace the context menu of items and headers', async () => {
      const element = await mount();
      const header = () => element.querySelector('.cell_header')!;
      expect(fire(header(), 'contextmenu').defaultPrevented).toBe(false);

      element.addEventListener('itemContextMenu', (event) => event.preventDefault());
      element.addEventListener('headerContextMenu', (event) => event.preventDefault());
      expect(fire(element.querySelector('.cell_record')!, 'contextmenu').defaultPrevented).toBe(true);
      expect(fire(header(), 'contextmenu').defaultPrevented).toBe(true);
    });
  });
  describe('column resizing', () => {
    const open = () => mount({ defaultDimensions: { allowResize: true } });
    const width = (element: Element, selector: string) => element.querySelector<HTMLElement>(selector)!.style.width;
    const pointer = (node: Element | Document, type: string, clientX: number) =>
      node.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 }));

    it('follows a drag of the right edge, without clicking', async () => {
      const element = await open();
      const clicked = vi.fn();
      element.addEventListener('itemClick', clicked);
      const cell = element.querySelector<HTMLElement>('.cell_record')!;
      cell.getBoundingClientRect = () => ({ left: 200, right: 350 }) as DOMRect;
      pointer(cell, 'pointerdown', 348);
      pointer(document, 'pointermove', 398);
      pointer(document, 'pointerup', 398);
      pointer(cell, 'click', 398);

      await vi.waitFor(() => expect(width(element, '.cell_record')).toBe('200px'));
      expect(clicked).not.toHaveBeenCalled();
    });

    it('resizes from the keyboard', async () => {
      const element = await open();
      await vi.waitFor(() => expect(element.querySelector('.cell_header[tabindex]')).not.toBeNull());
      const header = element.querySelector<HTMLElement>('.cell_header')!;
      header.focus();
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }));

      await vi.waitFor(() => expect(width(element, '.cell_header')).toBe('216px'));
    });
  });
  it('leaves no listener nor template behind once removed', async () => {
    const destructor = vi.fn();
    const added = new Map<string, number>();
    const count = (type: string, by: number) => added.set(type, (added.get(type) ?? 0) + by);
    const targets = [HTMLDivElement.prototype, document];
    const spies = targets.flatMap((target) => [
      vi.spyOn(target, 'addEventListener').mockImplementation(function (this: EventTarget, ...args) {
        count(args[0], 1);
        EventTarget.prototype.addEventListener.apply(this, args);
      }),
      vi.spyOn(target, 'removeEventListener').mockImplementation(function (this: EventTarget, ...args) {
        count(args[0], -1);
        EventTarget.prototype.removeEventListener.apply(this, args);
      }),
    ]);
    const cellTemplate: Row['cellTemplate'] = () => ({ element: document.createElement('b'), destructor: () => void destructor() });
    const element = await mount({ rows: [{ dataField: 'name', cellTemplate }], defaultDimensions: { allowResize: true } });
    // Only the listeners set on the scrolling area and the document are ours to remove.
    const observed = ['scroll', 'focusin', 'focusout', 'keydown', 'pointerdown', 'pointermove'];
    const balance = () => observed.map((type) => added.get(type) ?? 0);
    const mounted = balance();
    element.remove();
    spies.forEach((spy) => spy.mockRestore());

    expect(mounted.some((total) => total > 0)).toBe(true);
    expect(balance()).toEqual(observed.map(() => 0));
    expect(destructor).toHaveBeenCalledTimes(2);
  });
});

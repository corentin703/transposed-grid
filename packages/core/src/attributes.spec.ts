// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { applyAttributes, observeViewport } from './dom.js';
import { cellAttributes, createTransposedGrid, headerAttributes, rowAttributes, viewportAttributes } from './index.js';

const grid = createTransposedGrid({
  rows: [{ dataField: 'name' }, { dataField: 'a', group: 'g' }],
  groups: [{ name: 'g', collapsed: false }],
  items: [{ id: 'x' }, { id: 'y' }],
  primaryKey: 'id',
});
grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 600 });
const window = grid.getWindow();
const [pinned, group, field] = window.rows;

describe('attributes', () => {
  it('describes the whole grid to assistive technology, headers included', () => {
    expect(viewportAttributes(window)).toMatchObject({ role: 'grid', 'aria-rowcount': 3, 'aria-colcount': 3 });
  });

  it('sticks pinned rows and positions the others', () => {
    expect(rowAttributes(window, pinned!).style).toMatchObject({ position: 'sticky', top: '0px', width: '500px' });
    expect(rowAttributes(window, field!).style).toMatchObject({ position: 'absolute', top: '64px' });
  });

  it('keeps headers against the left edge', () => {
    expect(headerAttributes(window, group!)).toMatchObject({
      role: 'rowheader',
      className: 'group_header',
      style: { position: 'sticky', left: '0px', width: '200px' },
    });
  });

  it('places cells and stripes every other column', () => {
    const [first, second] = window.columns.map((column) => cellAttributes(field!, column));

    expect(first).toMatchObject({ role: 'gridcell', 'aria-colindex': 2, className: 'cell cell_record' });
    expect(second).toMatchObject({ className: 'cell cell_record cell-striped', style: { left: '350px' } });
    expect(cellAttributes(field!, window.columns[1]!, false).className).toBe('cell cell_record');
  });
});

describe('dom helpers', () => {
  it('drops styles that no longer apply', () => {
    const element = document.createElement('div');
    applyAttributes(element, { style: { position: 'absolute', left: '5px' } });
    applyAttributes(element, { style: { position: 'sticky' } });

    expect([element.style.position, element.style.left]).toEqual(['sticky', '']);
  });

  it('keeps the classes and styles it did not set', () => {
    const element = document.createElement('div');
    element.className = 'pumps';
    element.style.height = '500px';
    applyAttributes(element, { className: 'cell cell-striped', style: { left: '5px' } });
    applyAttributes(element, { className: 'cell', style: {} });

    expect([element.className, element.style.height, element.style.left]).toEqual(['pumps cell', '500px', '']);
  });

  it('reports the area now and on scroll, until disconnected', () => {
    const element = document.createElement('div');
    const setViewport = vi.fn();
    const disconnect = observeViewport(element, { setViewport });
    element.scrollTop = 40;
    element.dispatchEvent(new Event('scroll'));
    disconnect();
    element.dispatchEvent(new Event('scroll'));

    expect(setViewport.mock.calls.map(([viewport]) => viewport.scrollTop)).toEqual([0, 40]);
  });
  it('keeps the focused cell rendered, even once the focus has left', () => {
    const element = document.createElement('div');
    element.innerHTML =
      '<div role="row" data-data-field="name"><div role="gridcell" data-primary-key="A"></div></div>';
    document.body.append(element);
    const keepRow = vi.fn();
    const grid = { setViewport: () => {}, keepRow, navigate: () => undefined };
    const disconnect = observeViewport(element, grid as unknown as Parameters<typeof observeViewport>[1]);
    const cell = element.querySelector<HTMLElement>('[role="gridcell"]')!;
    expect(cell.tabIndex).toBe(0);
    cell.focus();
    cell.blur();
    disconnect();
    element.remove();

    expect(keepRow.mock.calls).toEqual([['field:name', 'A']]);
  });
});

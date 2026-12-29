// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { defineCustomElements } from '../../../dist/components/index.js';
import type { Components } from '../../components.js';
import type { CellTemplateProps, Row } from '../../types.js';

type TransposedGridElement = HTMLElement & Components.TransposedGrid;

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 });
  defineCustomElements();
});
afterEach(() => document.body.replaceChildren());

const items = [
  { ref: 'A', photo: 'a.png' },
  { ref: 'B', photo: 'b.png' },
];

const mount = async (rows: Row[], data: Record<string, unknown>[] = items) => {
  const element = document.createElement('transposed-grid') as TransposedGridElement;
  Object.assign(element, { rows, items: data, primaryKey: 'ref' });
  document.body.append(element);
  await element.redraw();
  return element;
};
const cells = (element: Element) => [...element.querySelectorAll<HTMLElement>('.cell_record')];
const image = ({ value }: CellTemplateProps) => {
  const img = document.createElement('img');
  img.src = String(value);
  return img;
};

describe('cell templates', () => {
  it('show the element the template returns', async () => {
    const element = await mount([{ dataField: 'photo', cellTemplate: image }]);

    expect(cells(element).map((cell) => cell.querySelector('img')?.getAttribute('src'))).toEqual(['a.png', 'b.png']);
  });

  it('give the template what the previous component gave it', async () => {
    const template = vi.fn(() => undefined);
    const rows = [{ dataField: 'photo', cellTemplate: template }];
    await mount(rows);

    expect(template).toHaveBeenCalledWith({
      value: 'a.png',
      originalValue: 'a.png',
      data: items[0],
      row: rows[0],
      group: undefined,
      primaryKey: 'ref',
    });
  });

  it('fall back to the text value when the template returns nothing', async () => {
    const element = await mount([{ dataField: 'photo', cellTemplate: () => undefined }]);

    expect(cells(element).map((cell) => cell.textContent)).toEqual(['a.png', 'b.png']);
  });

  it('build a cell only once while it stays on screen', async () => {
    const template = vi.fn(image);
    const element = await mount([{ dataField: 'photo', cellTemplate: template }]);
    const viewport = element.querySelector<HTMLElement>('[role="grid"]')!;
    viewport.scrollLeft = 10;
    viewport.dispatchEvent(new Event('scroll'));
    element.striped = false;
    await vi.waitFor(() => expect(element.querySelector('.cell-striped')).toBeNull());

    expect(template).toHaveBeenCalledTimes(2);
  });

  it('call constructor once the cell is in place, and destructor when it goes', async () => {
    const built: (string | null)[] = [];
    const destroyed = vi.fn();
    const element = await mount([
      {
        dataField: 'photo',
        cellTemplate: ({ value }) => ({
          element: document.createElement('span'),
          constructor: (cell: HTMLElement) => built.push(cell.getAttribute('data-primary-key')),
          destructor: () => destroyed(value),
        }),
      },
    ]);
    expect(built).toEqual(['A', 'B']);

    element.items = [items[1]!];
    await vi.waitFor(() => expect(destroyed).toHaveBeenCalledWith('a.png'));
    element.remove();

    expect(destroyed).toHaveBeenCalledTimes(2);
  });

  it('build a cell again when its item changes, and on redraw', async () => {
    const element = await mount([{ dataField: 'photo', cellTemplate: image }]);
    element.items = [{ ref: 'A', photo: 'new.png' }];
    await vi.waitFor(() => expect(cells(element)[0]!.querySelector('img')!.getAttribute('src')).toBe('new.png'));

    const before = cells(element)[0]!.firstChild;
    await element.redraw();

    expect(cells(element)[0]!.firstChild).not.toBe(before);
    expect(cells(element)[0]!.childNodes).toHaveLength(1);
  });

  it('keep the grid working when a template throws', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const element = await mount([
      {
        dataField: 'photo',
        cellTemplate: (props) => {
          if (props.value === 'a.png') throw new Error('broken template');
          return image(props);
        },
      },
    ]);

    expect(cells(element)[0]!.textContent).toBe('a.png');
    expect(cells(element)[1]!.querySelector('img')).not.toBeNull();
    expect(report).toHaveBeenCalled();
    report.mockRestore();
  });
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { useTransposedGrid, type UseTransposedGridOptions } from './index.js';

type Pump = { ref: string; name: string };

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 });
});
afterEach(cleanup);

const many: Pump[] = Array.from({ length: 100 }, (_, i) => ({ ref: `P${i}`, name: `Pump ${i}` }));

function Grid(options: UseTransposedGridOptions<Pump>) {
  const grid = useTransposedGrid(options);

  return (
    <div {...grid.viewportProps()}>
      <div {...grid.canvasProps()}>
        {grid.visibleRows.map((row) => (
          <div key={row.id} {...grid.rowProps(row)}>
            <div {...grid.headerProps(row)}>
              {row.kind === 'selection' ? null : row.kind === 'group' ? (
                <button onClick={() => grid.toggleGroup(row.group)}>{row.caption}</button>
              ) : row.sortable ? (
                <button onClick={() => grid.toggleSort(row.dataField)}>{row.caption}</button>
              ) : (
                row.caption
              )}
            </div>
            {row.kind === 'field' &&
              grid.visibleColumns.map((column) => (
                <div key={column.key} {...grid.cellProps(row, column)}>
                  {column.editing?.dataField === row.dataField ? (
                    <input {...grid.editorProps(row, column)} />
                  ) : (
                    column.item[row.dataField as keyof Pump]
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const cells = (container: HTMLElement) =>
  [...container.querySelectorAll('[role="gridcell"]')].map((cell) => cell.textContent);
// Rows built inline on purpose: a new array at every render must not loop.
const view = (items: Pump[]) => (
  <Grid rows={[{ dataField: 'name', caption: 'Name' }]} items={items} primaryKey="ref" />
);

describe('useTransposedGrid', () => {
  it('renders only the visible columns, with their geometry and roles', () => {
    const { container } = render(view(many));

    // 600 px of data: 4 columns plus 3 of overscan
    expect(cells(container)).toHaveLength(7);
    expect(container.querySelector<HTMLElement>('[role="gridcell"]')!.style.width).toBe('150px');
    expect(container.querySelector('[role="grid"]')!.getAttribute('aria-colcount')).toBe('101');
  });

  it('follows the scroll', () => {
    const { container } = render(view(many));
    const viewport = container.querySelector<HTMLElement>('[role="grid"]')!;
    act(() => {
      viewport.scrollLeft = 1500;
      fireEvent.scroll(viewport);
    });

    expect(cells(container)[0]).toBe('Pump 7');
  });

  it('follows new items', () => {
    const { container, rerender } = render(view(many));
    rerender(view([{ ref: 'z', name: 'Last' }]));

    expect(cells(container)).toEqual(['Last']);
  });

  it('works in strict mode and unmounts cleanly', () => {
    const { container, unmount } = render(<StrictMode>{view(many)}</StrictMode>);

    expect(cells(container)).toHaveLength(7);
    unmount();
  });

  it('toggles a group', () => {
    const { container, getByText } = render(
      <Grid
        rows={[{ dataField: 'name', group: 'g' }]}
        groups={[{ name: 'g', caption: 'General', collapsed: false }]}
        items={many}
        primaryKey="ref"
      />,
    );
    act(() => getByText('General').click());

    expect(cells(container)).toEqual([]);
  });
  it('accepts items built again at every render', () => {
    function Derived() {
      // Same component as the hook: the items are new at each of its renders.
      const grid = useTransposedGrid({ items: many.map((pump) => ({ ...pump })), primaryKey: 'ref' });

      return (
        <div {...grid.viewportProps()}>
          {grid.visibleColumns.map((column) => (
            <div key={column.key} role="gridcell">
              {column.item.name}
            </div>
          ))}
        </div>
      );
    }
    const { container } = render(<Derived />);

    expect(cells(container)).toHaveLength(7);
  });
  it('sorts from a header', () => {
    const items = [{ ref: 'A', name: 'b' }, { ref: 'B', name: 'a' }];
    const { container, getByText } = render(
      <Grid rows={[{ dataField: 'name', caption: 'Name', allowSorting: true }]} items={items} primaryKey="ref" />,
    );
    act(() => getByText('Name').click());

    expect(cells(container)).toEqual(['a', 'b']);
  });
  it('selects on a click, except on a control', () => {
    const { container } = render(
      <Grid rows={[{ dataField: 'name' }]} items={many.slice(0, 2)} primaryKey="ref" selection={{ mode: 'multiple' }} />,
    );
    const cell = () => container.querySelector<HTMLElement>('[role="gridcell"]')!;
    act(() => cell().click());

    expect(cell().getAttribute('aria-selected')).toBe('true');
    const button = document.createElement('button');
    cell().append(button);
    act(() => button.click());
    expect(cell().getAttribute('aria-selected')).toBe('true');
  });
  it('edits a cell', () => {
    const { container } = render(
      <Grid rows={[{ dataField: 'name' }]} items={many.slice(0, 1)} primaryKey="ref" editing={{ allowUpdating: true }} />,
    );
    act(() => container.querySelector<HTMLElement>('[role="gridcell"]')!.click());
    const input = container.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    fireEvent.input(input, { target: { value: 'New' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(cells(container)).toEqual(['New']);
    expect(container.querySelector('[role="gridcell"]')!.classList).toContain('cell-updated');
  });
});

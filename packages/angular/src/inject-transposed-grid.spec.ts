// @vitest-environment jsdom
import { Component, input, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { injectTransposedGrid, TransposedGridDirectives } from './index';

type Pump = { ref: string; name: string };

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 });
});
afterEach(() => TestBed.resetTestingModule());

const many: Pump[] = Array.from({ length: 100 }, (_, i) => ({ ref: `P${i}`, name: `Pump ${i}` }));

@Component({
  selector: 'app-grid',
  imports: [TransposedGridDirectives],
  template: `
    <div [tgViewport]="grid">
      <div tgCanvas>
        @for (row of grid.visibleRows(); track row.id) {
          <div [tgRow]="row">
            <div tgHeader>
              @if (row.kind === 'selection') {
                {{ row.caption }}
              } @else if (row.kind === 'group') {
                <button (click)="grid.toggleGroup(row.group)">{{ row.caption }}</button>
              } @else if (row.sortable) {
                <button (click)="grid.toggleSort(row.dataField)">{{ row.caption }}</button>
              } @else {
                {{ row.caption }}
              }
            </div>
            @if (row.kind === 'field') {
              @for (column of grid.visibleColumns(); track column.key) {
                <div [tgCell]="column">
                  @if (column.editing?.dataField === row.dataField) {
                    <input tgEditor />
                  } @else {
                    {{ column.item.name }}
                  }
                </div>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
})
class Grid {
  readonly pumps = input.required<Pump[]>();
  readonly grouped = input(false);
  readonly striped = input(true);
  readonly sortable = input(false);
  readonly selecting = input(false);
  readonly editable = input(false);
  protected readonly grid = injectTransposedGrid<Pump>(() => ({
    rows: [{ dataField: 'name', caption: 'Name', group: this.grouped() ? 'g' : undefined, allowSorting: this.sortable() }],
    groups: [{ name: 'g', caption: 'General', collapsed: false }],
    items: this.pumps(),
    primaryKey: 'ref',
    striped: this.striped(),
    editing: { allowUpdating: this.editable() },
    selection: this.selecting() ? { mode: 'multiple' as const } : undefined,
  }));
}

const mount = async (pumps: Pump[], grouped = false) => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  const fixture = TestBed.createComponent(Grid);
  fixture.componentRef.setInput('pumps', pumps);
  fixture.componentRef.setInput('grouped', grouped);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const cells = () => [...host.querySelectorAll('[role="gridcell"]')].map((cell) => cell.textContent?.trim());
  return { fixture, host, cells };
};

describe('injectTransposedGrid', () => {
  it('renders only the visible columns, with their geometry and roles', async () => {
    const { host, cells } = await mount(many);

    expect(cells()).toHaveLength(7);
    expect(host.querySelector<HTMLElement>('[role="gridcell"]')!.style.width).toBe('150px');
    expect(host.querySelector('[role="grid"]')!.getAttribute('aria-colcount')).toBe('101');
    expect(host.querySelector('[role="rowheader"]')!.textContent?.trim()).toBe('Name');
  });

  it('follows the scroll', async () => {
    const { fixture, host, cells } = await mount(many);
    const viewport = host.querySelector<HTMLElement>('[role="grid"]')!;
    viewport.scrollLeft = 1500;
    viewport.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();

    expect(cells()[0]).toBe('Pump 7');
  });

  it('follows new items', async () => {
    const { fixture, cells } = await mount(many);
    fixture.componentRef.setInput('pumps', [{ ref: 'z', name: 'Last' }]);
    await fixture.whenStable();

    expect(cells()).toEqual(['Last']);
  });

  it('stops listening when destroyed', async () => {
    const { fixture, host } = await mount(many);
    const viewport = host.querySelector<HTMLElement>('[role="grid"]')!;
    const removed = vi.spyOn(viewport, 'removeEventListener');
    fixture.destroy();

    expect(removed).toHaveBeenCalledWith('scroll', expect.any(Function));
  });

  it('toggles a group', async () => {
    const { fixture, host, cells } = await mount(many, true);
    host.querySelector('button')!.click();
    await fixture.whenStable();

    expect(cells()).toEqual([]);
  });
  it('follows a change of striping', async () => {
    const { fixture, host } = await mount(many);
    expect(host.querySelector('.cell-striped')).not.toBeNull();
    fixture.componentRef.setInput('striped', false);
    await fixture.whenStable();

    expect(host.querySelector('.cell-striped')).toBeNull();
  });
  it('sorts from a header', async () => {
    const { fixture, host, cells } = await mount([{ ref: 'A', name: 'b' }, { ref: 'B', name: 'a' }]);
    fixture.componentRef.setInput('sortable', true);
    await fixture.whenStable();
    host.querySelector('button')!.click();
    await fixture.whenStable();

    expect(cells()).toEqual(['a', 'b']);
  });
  it('selects on a click', async () => {
    const { fixture, host } = await mount(many);
    fixture.componentRef.setInput('selecting', true);
    await fixture.whenStable();
    const cell = () => host.querySelector<HTMLElement>('[role="gridcell"]')!;
    cell().click();
    await fixture.whenStable();

    expect(cell().getAttribute('aria-selected')).toBe('true');
  });
  it('edits a cell', async () => {
    const { fixture, host, cells } = await mount(many.slice(0, 1));
    fixture.componentRef.setInput('editable', true);
    await fixture.whenStable();
    host.querySelector<HTMLElement>('[role="gridcell"]')!.click();
    await fixture.whenStable();
    const input = host.querySelector('input')!;
    expect(input.value).toBe('Pump 0');
    input.value = 'New';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await fixture.whenStable();

    expect(cells()).toEqual(['New']);
  });
});

import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import type { EditingOptions } from 'transposed-grid-core';
import { injectTransposedGrid, TransposedGridDirectives } from 'transposed-grid-angular';
import { getComparison, getSelection, shownItems, subscribeComparison } from '../shared/comparison';
import { currentDemo } from '../shared/demos';
import { editing, editingControls } from '../shared/editing';
import '../shared/grid.css';
import { announce, mountNavigation } from '../shared/navigation';
import '../shared/page.css';
import type { Pump } from '../shared/pumps';

const demo = currentDemo();
const pumps = demo.makeItems();

@Component({
  selector: 'app-pumps',
  imports: [TransposedGridDirectives],
  template: `
    <div [tgViewport]="grid" [class]="'pumps ' + theme" aria-label="Pumps">
      <div tgCanvas>
        @for (row of grid.visibleRows(); track row.id) {
          <div [tgRow]="row">
            <div tgHeader (click)="row.sortable && grid.toggleSort(row.dataField)">
              @if (row.kind === 'selection') {
                <input
                  type="checkbox"
                  aria-label="Select all"
                  [checked]="row.status === 'all'"
                  [indeterminate]="row.status === 'some'"
                  (change)="grid.selectAll($any($event.target).checked)"
                />
                {{ row.caption }}
              } @else if (row.kind === 'group') {
                <button type="button" [attr.aria-expanded]="!row.collapsed" (click)="grid.toggleGroup(row.group)">
                  {{ row.collapsed ? '▸' : '▾' }} {{ row.caption }}
                </button>
              } @else if (row.sortable) {
                <button type="button">
                  {{ row.caption }}<span aria-hidden="true">{{ row.sort ? (row.sort === 'asc' ? ' ▲' : ' ▼') : '' }}</span>
                </button>
              } @else {
                {{ row.caption }}
              }
            </div>
            @if (row.kind === 'selection') {
              @for (column of grid.visibleColumns(); track column.key) {
                <div [tgCell]="column">
                  <input
                    type="checkbox"
                    [attr.aria-label]="'Select ' + column.key"
                    [checked]="column.selected"
                    (change)="grid.toggleSelection(column.key, $any($event.target).checked)"
                  />
                </div>
              }
            }
            @if (row.kind === 'field') {
              @for (column of grid.visibleColumns(); track column.key) {
                <div [tgCell]="column">
                  <!-- The adapter is headless: a cell holds whatever you write. -->
                  @if (column.editing?.dataField === row.dataField) {
                    <input tgEditor />
                    @if (column.editing?.error; as error) {
                      <span class="cell_error" role="alert">{{ error }}</span>
                    }
                  } @else {
                  @switch (row.dataField) {
                    @case ('photo') {
                      <img class="photo" [src]="column.item['photo']" [alt]="'Drawing of ' + column.item.name" />
                    }
                    @case ('status') {
                      <span [class]="'badge badge-' + column.item['status']">{{ column.item['status'] }}</span>
                    }
                    @case ('load') {
                      <meter max="100" [value]="column.item['load']" [attr.aria-label]="'Load ' + column.item['load'] + '%'"></meter>
                    }
                    @case ('datasheet') {
                      <button type="button" class="datasheet" (click)="open(column.item)">{{ column.item['datasheet'] }}</button>
                    }
                    @default {
                      {{ column.item[row.dataField] }}
                    }
                  }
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
class PumpComparison {
  protected readonly theme = demo.theme ?? '';
  private readonly comparison = signal(getComparison());
  private readonly items = signal(shownItems(pumps));
  private readonly selection = signal(getSelection());
  protected readonly grid = injectTransposedGrid<Pump>(() => ({
    rows: demo.rows,
    groups: demo.groups,
    fixedGroups: demo.fixedGroups,
    items: this.items(),
    selection: demo.compares ? this.selection() : undefined,
    editing: demo.edits ? (editing as EditingOptions<Pump>) : undefined,
    comparison: demo.compares ? this.comparison() : undefined,
    primaryKey: 'ref',
    defaultDimensions: { allowResize: true },
  }));

  constructor() {
    if (demo.edits) {
      const controls = editingControls({ save: () => this.grid.saveEdit(), cancel: () => this.grid.cancelEdit() });
      document.querySelector('h1')?.after(controls);
    }
    subscribeComparison(() => {
      this.comparison.set(getComparison());
      this.items.set(shownItems(pumps));
      this.selection.set(getSelection());
    });
  }

  protected open(pump: Pump) {
    announce(`Datasheet ${pump['datasheet']} of ${pump.name}`);
  }
}

mountNavigation();

bootstrapApplication(PumpComparison, { providers: [provideZonelessChangeDetection()] });

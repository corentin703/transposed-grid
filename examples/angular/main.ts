import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { injectTransposedGrid, TransposedGridDirectives } from '@transposed-grid/angular';
import '../shared/grid.css';
import '../shared/page.css';
import { groups, makePumps, rows, type Pump } from '../shared/pumps';

const pumps = makePumps();

@Component({
  selector: 'app-pumps',
  imports: [TransposedGridDirectives],
  template: `
    <div [tgViewport]="grid" class="pumps" aria-label="Pumps">
      <div tgCanvas>
        @for (row of grid.visibleRows(); track row.id) {
          <div [tgRow]="row">
            <div tgHeader>
              @if (row.kind === 'group') {
                <button type="button" [attr.aria-expanded]="!row.collapsed" (click)="grid.toggleGroup(row.group)">
                  {{ row.collapsed ? '▸' : '▾' }} {{ row.caption }}
                </button>
              } @else {
                {{ row.caption }}
              }
            </div>
            @if (row.kind === 'field') {
              @for (column of grid.visibleColumns(); track column.key) {
                <div [tgCell]="column">{{ column.item[row.dataField] }}</div>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
})
class PumpComparison {
  protected readonly grid = injectTransposedGrid<Pump>(() => ({ rows, groups, items: pumps, primaryKey: 'ref' }));
}

bootstrapApplication(PumpComparison, { providers: [provideZonelessChangeDetection()] });

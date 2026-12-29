// Each way of using the grid renders two records, with a value that looks like markup.
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

const { window } = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
// The DOM takes precedence over what Node also defines, such as Event.
const events = ['Event', 'CustomEvent', 'EventTarget'];
for (const name of Object.getOwnPropertyNames(window)) {
  if (name in globalThis && !events.includes(name)) continue;
  Object.defineProperty(globalThis, name, { configurable: true, get: () => window[name] });
}
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 800 });
Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { get: () => 400 });

const options = { primaryKey: 'ref', items: [{ ref: 'A', name: '<img src=x>' }, { ref: 'B', name: 'Pump B' }] };
const expected = ['<img src=x>', 'Pump B'];

const until = async (check) => {
  for (let attempt = 0; attempt < 200 && !check(); attempt++) await new Promise((resolve) => setTimeout(resolve, 10));
};
const verify = async (label, host) => {
  const texts = () => [...host.querySelectorAll('[data-data-field="name"] [role="gridcell"]')].map((cell) => cell.textContent.trim());
  await until(() => texts().length === 2);
  assert.deepEqual(texts(), expected, label);
  assert.equal(host.querySelector('img'), null, `${label}: data read as markup`);
  console.log(`${label} : ok`);
};
const host = () => document.body.appendChild(document.createElement('div'));

// Web component
const { defineCustomElements } = await import('transposed-grid');
defineCustomElements();
const element = document.createElement('transposed-grid');
Object.assign(element, options);
host().append(element);
await verify('Web component', element);

// React
const { createElement: h } = await import('react');
const { createRoot } = await import('react-dom/client');
const { useTransposedGrid } = await import('transposed-grid-react');
function Pumps() {
  const grid = useTransposedGrid(options);
  return h('div', grid.viewportProps(), h('div', grid.canvasProps(), grid.visibleRows.map((row) =>
    h('div', { key: row.id, ...grid.rowProps(row) }, h('div', grid.headerProps(row), row.caption),
      grid.visibleColumns.map((column) => h('div', { key: column.key, ...grid.cellProps(row, column) }, column.item[row.dataField]))))));
}
const reactHost = host();
createRoot(reactHost).render(h(Pumps));
await verify('React 18', reactHost);

// Angular
await import('@angular/compiler');
const { Component, provideZonelessChangeDetection } = await import('@angular/core');
const { bootstrapApplication } = await import('@angular/platform-browser');
const { injectTransposedGrid, TransposedGridDirectives } = await import('transposed-grid-angular');
class App {
  grid = injectTransposedGrid(() => options);
}
Component({
  selector: 'app-pumps',
  imports: [TransposedGridDirectives],
  template: `<div [tgViewport]="grid"><div tgCanvas>
    @for (row of grid.visibleRows(); track row.id) {
      <div [tgRow]="row"><div tgHeader>{{ row.caption }}</div>
        @for (column of grid.visibleColumns(); track column.key) {
          <div [tgCell]="column">{{ $any(column.item)[$any(row).dataField] }}</div>
        }
      </div>
    }
  </div></div>`,
})(App);
const angularHost = document.body.appendChild(document.createElement('app-pumps'));
await bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
await verify('Angular 22.0', angularHost);
process.exit(0);

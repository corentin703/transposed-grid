import { defineCustomElements, type Components, type Row } from '@transposed-grid/element';
import { getComparison, subscribeComparison } from '../shared/comparison';
import { currentDemo } from '../shared/demos';
import { announce, mountNavigation } from '../shared/navigation';
import '../shared/page.css';

/** Elements are built with the DOM, never from markup strings. */
function create<K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<HTMLElementTagNameMap[K]>) {
  return Object.assign(document.createElement(tag), properties);
}

const templates: Record<string, Row['cellTemplate']> = {
  photo: ({ value, data }) => create('img', { className: 'photo', src: String(value), alt: `Drawing of ${data['name']}` }),
  status: ({ value }) => create('span', { className: `badge badge-${value}`, textContent: String(value) }),
  load: ({ value }) => create('meter', { max: 100, value: Number(value), ariaLabel: `Load ${value}%` }),
  datasheet: ({ value, data }) =>
    create('button', {
      type: 'button',
      className: 'datasheet',
      textContent: String(value),
      onclick: () => announce(`Datasheet ${value} of ${data['name']}`),
    }),
};

mountNavigation();
defineCustomElements();

const demo = currentDemo();
const grid = document.querySelector('transposed-grid') as HTMLElement & Components.TransposedGrid;
if (demo.theme) grid.classList.add(demo.theme);
grid.primaryKey = 'ref';
grid.rows = demo.rows.map((row) => ({ ...row, cellTemplate: templates[row.dataField] }));
grid.groups = demo.groups;
grid.fixedGroups = demo.fixedGroups;
grid.items = demo.makeItems();
if (demo.compares) {
  grid.comparison = getComparison();
  subscribeComparison(() => (grid.comparison = getComparison()));
}

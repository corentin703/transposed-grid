// The public surface, as an application would write it.
import { createTransposedGrid, type GridOptions } from 'transposed-grid-core';
import { defineCustomElements, type Components, type Row, type ToolbarOptions } from 'transposed-grid';
import { useTransposedGrid } from 'transposed-grid-react';
import { injectTransposedGrid } from 'transposed-grid-angular';

const options: GridOptions = { primaryKey: 'ref', items: [], comparison: {}, selection: {}, editing: {} };
createTransposedGrid(options).toggleSort('name');
defineCustomElements();

declare const element: HTMLElement & Components.TransposedGrid;
const rows: Row[] = [{ dataField: 'name', cellTemplate: ({ value }) => Object.assign(document.createElement('b'), { textContent: String(value) }) }];
// Written apart, without a type of its own: it must still be accepted.
const withLifeCycle = () => ({ element: document.createElement('b'), destructor: () => {} });
rows.push({ dataField: 'other', cellTemplate: withLifeCycle });
const toolbar: ToolbarOptions = { left: [{ caption: 'Export' }] };
element.rows = rows;
element.toolbar = toolbar;
void element.saveEdit();

export const hooks = [useTransposedGrid, injectTransposedGrid];

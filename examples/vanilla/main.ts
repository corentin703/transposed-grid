import { defineCustomElements, type TransposedGridElement } from '@transposed-grid/element';
import '../shared/page.css';
import { groups, makePumps, rows } from '../shared/pumps';

defineCustomElements();

const grid = document.querySelector('transposed-grid') as TransposedGridElement;
grid.primaryKey = 'ref';
grid.rows = rows;
grid.groups = groups;
grid.items = makePumps();

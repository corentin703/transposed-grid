# @transposed-grid/core

Cœur headless de la grille transposée : un enregistrement par colonne, un champ par ligne. Aucun DOM, aucun style.

```ts
import { createGrid } from '@transposed-grid/core';

const grid = createGrid({
  fields: [{ id: 'flow', label: 'Débit (m³/h)' }, { id: 'pressure' }],
  records: [{ ref: 'A', flow: 12, pressure: 6 }, { ref: 'B', flow: 18 }],
  primaryKey: 'ref',
});

grid.columns; // [{ key: 'A', record }, { key: 'B', record }]
grid.rows[0]; // { field, label: 'Débit (m³/h)', cells: [{ key: 'A', value: 12 }, { key: 'B', value: 18 }] }
```

## Exports

- `createGrid(options)` : calcule le modèle.
- `GridError` : `code` vaut `duplicate-field-id`, `duplicate-record-key` ou `invalid-record-key`.
  Une clé est une chaîne non vide ou un nombre fini ; `1` et `'1'` sont considérées comme la même clé.
- Types : `GridOptions`, `Grid`, `Field`, `Column`, `Row`, `Cell`, `RecordKey`, `GridErrorCode`.

Un champ lit la propriété de même nom sur l'enregistrement ; sans `label`, la ligne porte l'`id`.

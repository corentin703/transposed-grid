# @transposed-grid/core

Cœur headless de la grille transposée : un item par colonne, un champ par ligne. Aucun DOM sur l'entrée principale.

```ts
const grid = createTransposedGrid({
  rows: [{ dataField: 'flow', caption: 'Débit' }],
  items: [{ ref: 'A', flow: 12 }],
  primaryKey: 'ref',
});
grid.subscribe(() => render(grid.getWindow()));
grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 600 });
```

## Exports

- `createTransposedGrid(options)` : `setOptions`, `setViewport`, `getWindow`, `toggleGroup`, `subscribe`.
  `getWindow` renvoie la même référence tant que rien de visible ne change. Un item modifié sur place n'est pas
  détecté : passer un nouvel objet.
- `GridError` : `code` vaut `missing-primary-key`, `invalid-record-key`, `duplicate-record-key` ou
  `duplicate-data-field`. Une clé est une chaîne non vide ou un nombre fini ; `1` et `'1'` sont la même clé.
- Types : `GridOptions`, `GridViewport`, `GridWindow`, `WindowRow`, `WindowColumn`, `Row`, `Group`.

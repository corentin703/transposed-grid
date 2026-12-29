# @transposed-grid/element

Web component `<transposed-grid>`, sans framework. Lecture seule pour l'instant (J1).

```js
import { defineCustomElements } from '@transposed-grid/element';

defineCustomElements();
const grid = document.querySelector('transposed-grid');
grid.primaryKey = 'ref';
grid.items = [{ ref: 'A', flow: 12 }];
grid.rows = [{ dataField: 'flow', caption: 'Débit' }];
```

- Exports : `defineCustomElements()`, `TransposedGridElement`.
- Propriétés : `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `height` (400 px par défaut), `striped`,
  `defaultDimensions`, `headerDimensions`, `tableClass`.
- Attributs : `primary-key`, `height`, `striped`, `table-class`, `aria-label`, `aria-labelledby` (les deux derniers
  nomment la grille).
- Un tableau `items` modifié sur place n'est pas détecté : en affecter un nouveau.
- Évènements : `groupToggled` (annulable), `contentRendered`. Méthode : `redraw()`.
- Des données invalides sont signalées par `console.error` ; la grille garde son dernier état valide.

Migration depuis `transposed-grid` 1.x : `docs/migration.md`.

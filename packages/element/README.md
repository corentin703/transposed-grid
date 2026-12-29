# @transposed-grid/element

Web component `<transposed-grid>`, écrit avec Stencil (runtime inclus : rien d'autre à installer). Lecture seule pour l'instant (J1).

```js
import { defineCustomElements } from '@transposed-grid/element';

defineCustomElements();
const grid = document.querySelector('transposed-grid');
grid.primaryKey = 'ref';
grid.items = [{ ref: 'A', flow: 12 }];
grid.rows = [{ dataField: 'flow', caption: 'Débit' }];
```

- Exports : `defineCustomElements()`, `setNonce()`, types `Components`, `JSX`, `Row`, `Group`, `GroupToggledEvent`,
  `DimensionSettings`.
- Propriétés : `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `height` (400 px par défaut), `striped`,
  `defaultDimensions`, `headerDimensions`, `tableClass`.
- Attributs : `primary-key`, `height`, `striped`, `table-class`, `aria-label`, `aria-labelledby` (les deux derniers
  nomment la grille).
- Un tableau `items` modifié sur place n'est pas détecté : en affecter un nouveau.
- Évènements : `groupToggled` (annulable), `contentRendered`. Méthode : `redraw()`.
- Le rendu est asynchrone : `await grid.redraw()` avant de lire le DOM.
- Des données invalides sont signalées par `console.error` ; la grille garde son dernier état valide.

## Politique de sécurité du contenu (CSP)

La feuille de style est insérée dans une balise `<style>`. Avec un `style-src` strict, fournir un nonce, sinon la
grille s'affiche sans style : `<meta name="csp-nonce" content="…">` dans la page, ou `setNonce('…')`, exporté par le
paquet. Le même nonce figure dans la directive `style-src`.

## Développement

Source : `src/components/transposed-grid/` (`.tsx` et `.css`). Les tests portent sur le paquet construit :
`npm run build` avant `npm test`.

Migration depuis `transposed-grid` 1.x : `docs/migration.md`.

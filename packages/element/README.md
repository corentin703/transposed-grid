# transposed-grid

Web component `<transposed-grid>`, écrit avec Stencil (runtime inclus : rien d'autre à installer). Lecture seule pour l'instant (J1).

```js
import { defineCustomElements } from 'transposed-grid';

defineCustomElements();
const grid = document.querySelector('transposed-grid');
grid.primaryKey = 'ref';
grid.items = [{ ref: 'A', flow: 12 }];
grid.rows = [{ dataField: 'flow', caption: 'Débit' }];
```

- Exports : `defineCustomElements()`, `setNonce()`, types `Components`, `JSX`, `Row`, `CellTemplateProps`, `CellTemplateResult`, `Group`, `GroupToggledEvent`,
  `DimensionSettings`, `ComparisonOptions`.
- Propriétés : `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `height` (400 px par défaut), `striped`,
  `defaultDimensions`, `headerDimensions`, `tableClass`.
- Attributs : `primary-key`, `height`, `striped`, `table-class`, `allow-sorting`, `aria-label`, `aria-labelledby` (les deux derniers
  nomment la grille).
- Un tableau `items` modifié sur place n'est pas détecté : en affecter un nouveau.
- Comparaison : `grid.comparison = { reference: 'A', onlyDifferences: true }` (un nouvel objet à chaque
  changement). `row.comparable: false` exclut un champ d'identité. Couleurs : `--transposed-table-reference-bg`, `--transposed-table-difference-bg`,
  `--transposed-table-difference-color`.
- Sélection : `grid.selection = { mode: 'multiple' }` ; `selectAction` vaut `click` (défaut), `doubleClick` ou
  `checkboxOnly`. `checkboxTemplate` (types `CheckBoxTemplate`, `CheckBoxTemplateProps`) dessine vos cases ;
  variables `--transposed-table-selected-bg` et `-color`. Types `SelectionOptions`, `SelectionState`.
  Évènements `itemSelectionChange` (annulable), `itemClick` (annulable : empêche la sélection), `itemDoubleClick`.
- Édition : `grid.editing = { allowUpdating: true }` ; `Entrée`, `Échap`, `Tab`, `Ctrl+Z`. Éditeur propre à une
  ligne : `editionCellTemplate` (type `EditCellTemplateProps`). Méthodes `saveEdit()`, `cancelEdit()` ;
  évènements `editionStarted`, `editionValidation`, `editionEnded`, `save`, `cancel` (annulable). Types
  `EditingOptions`, `EditionResult`, `EditionValidationEvent`, `EditionCancelEvent`.
- Barre d'outils : `grid.toolbar = { left, center, right }` (boutons `{ caption, onClick }`) ; « Save » et « Cancel »
  s'ajoutent quand l'édition est permise, libellés par `editing.texts`. `toolbarTemplate` la dessine à votre place.
  Types `ToolbarOptions`, `ToolbarButtonOptions`, `ToolbarTemplate`.
- TypeScript : `moduleResolution: "bundler"` (les types générés par Stencil n'ont pas d'extensions).
- Un template renvoie un élément ou un `CellTemplateContent` (`element`, `destructor?`, `focus?`), avec au besoin
  un `constructor(cellule)`.
- Détail des évènements d'item : type `ItemEvent`.
- Évènements de pointeur : `itemHovering`, `itemContextMenu` et `headerContextMenu` (annuler ferme le menu du
  navigateur).
- Redimensionnement : `grid.defaultDimensions = { allowResize: true }` ; bord droit à la souris, `Alt+←/→` au
  clavier.
- Clavier : `Tab` entre et sort de la grille, les flèches parcourent les cellules, `Entrée`/`F2` agit, `Espace`
  sélectionne. Couleur du contour : `--transposed-table-focus-color`.
- Tri : `allowSorting` (lignes déduites) ou `row.allowSorting`, ordre initial par `row.orderedBy`.
- Évènements : `groupToggled` (annulable), `headerClick` (annulable : empêche le tri), `contentRendered`. Méthode : `redraw()`.
- Le rendu est asynchrone : `await grid.redraw()` avant de lire le DOM.
- Des données invalides sont signalées par `console.error` ; la grille garde son dernier état valide.

## Afficher autre chose que du texte

`row.cellTemplate` remplit la cellule comme on veut : image, bouton, jauge… Même signature que l'ancien composant.

```js
grid.rows = [
  {
    dataField: 'photo',
    dimensions: { pixelHeight: 80 },
    cellTemplate: ({ value, data }) => Object.assign(document.createElement('img'), { src: value, alt: data.name }),
  },
];
```

- Reçoit `value`, `originalValue`, `data` (l'item), `row`, `group`, `primaryKey`.
- Renvoie un élément, `{ element, constructor?, destructor?, focus? }`, ou `undefined` pour garder le texte.
  `constructor(cellule)` est appelé une fois l'élément en place, `destructor()` quand la cellule quitte l'écran.
- Appelé quand une cellule entre à l'écran, puis quand son item change ou sur `redraw()` : ne pas y garder d'état.
- La hauteur ne s'adapte pas au contenu : la fixer avec `dimensions.pixelHeight`.
- La grille n'interprète jamais de chaîne comme du HTML ; construire les éléments avec le DOM.
- Une exception dans un template est signalée par `console.error` et la cellule affiche le texte.

## Politique de sécurité du contenu (CSP)

La feuille de style est insérée dans une balise `<style>`. Avec un `style-src` strict, fournir un nonce, sinon la
grille s'affiche sans style : `<meta name="csp-nonce" content="…">` dans la page, ou `setNonce('…')`, exporté par le
paquet. Le même nonce figure dans la directive `style-src`.

## Développement

Source : `src/components/transposed-grid/` (`.tsx` et `.css`). Les tests portent sur le paquet construit :
`npm run build` avant `npm test`.

Migration depuis `transposed-grid` 1.x : `docs/migration.md`.

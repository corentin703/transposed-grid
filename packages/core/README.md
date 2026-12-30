# transposed-grid-core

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

- `createTransposedGrid(options)` : `setOptions`, `setViewport`, `getWindow`, `toggleGroup`, `keepRow`, `toggleSort`, `subscribe`.
  `getWindow` renvoie la même référence tant que rien de visible ne change. Un item modifié sur place n'est pas
  détecté : passer un nouvel objet, dans un nouveau tableau.
- Tri : `row.allowSorting` (ou `allowSorting` global pour des lignes déduites), `row.orderedBy` pour l'ordre
  initial, `toggleSort(dataField)` (croissant puis alternance, un seul champ). Les valeurs vides restent à la fin ;
  le tableau fourni n'est pas modifié. La ligne de fenêtre porte `sortable` et `sort`. Type `SortOrder`.
- Comparaison : `comparison: { reference?, onlyDifferences? }`. Les cellules portent `cell-reference` ou
  `cell-different` et une `aria-description` ; une ligne `comparable: false` (champ d'identité) n'est jamais
  marquée différente ni masquée ; la référence est le premier item fourni par défaut. `sameValue(a, b)`
  dit si deux valeurs sont tenues pour égales (vides, dates, tableaux et objets simples par contenu ; `Map`,
  `Set` et instances de classes seulement à elles-mêmes). Type `ComparisonOptions`.
- Sélection : `selection: { mode, allowSelectAll?, selectAction?, onSelectionChange? }` ajoute une ligne
  épinglée `kind: 'selection'` ; les colonnes portent `selected`. Méthodes `getSelection`, `toggleSelection`,
  `selectAll`, `activate(key, 'click' | 'doubleClick')` ; `event.canceled = true` refuse le changement. Les items
  retirés quittent la sélection. Types `SelectionOptions`, `SelectionState`, `SelectionEvent`, `SelectionMode`,
  `SelectAction`, `SelectionStatus`, `SelectionWindowRow`. `position: 'top' | 'bottom' | 'both'` (type
  `SelectionPosition`, `top` par défaut) dit où la ligne reste collée. `isControl` (`core/dom`) reconnaît un clic sur un
  contrôle placé dans une cellule.
- Édition : `editing: { allowUpdating, startEditAction?, optionRowName?, onValidate?, onStart?, onEnd?, onSave?,
  onCancel? }`, droits affinés par `row.editing` puis `item[optionRowName]`. Les items fournis ne sont jamais
  modifiés ; les colonnes portent `item` (avec les changements), `original`, `draft` et `editing`. Méthodes
  `startEdit`, `setEditValue`, `commitEdit`, `revertEdit`, `undoEdit`, `editNext`, `getChanges`, `saveEdit`,
  `cancelEdit`. `editorAttributes` et, dans `core/dom`, `fillEditor`, `readEditor`, `handleEditorKey` branchent un
  champ (type `EditorActions`). `editing.texts` nomme les boutons qu'un rendu ajoute. Types `EditingOptions`, `StartEditAction`, `EditorType`, `CellEdit`, `EditEvent`,
  `EditionResult`, `EditionValidationEvent`, `EditionCancelEvent`. Après enregistrement, les valeurs restent
  affichées jusqu'à ce que l'application fournisse un nouveau tableau d'items.
- Clavier : `observeViewport` (`core/dom`) applique le motif « grid » d'ARIA sans rien demander au rendu : une seule
  étape de tabulation, flèches, `Début`/`Fin` (`Ctrl` : première et dernière cellule), `Page préc./suiv.`,
  `Entrée`/`F2` (éditeur, sinon contrôle de la cellule ; en-tête : tri ou repli), `Espace` (sélection), `Échap`
  (revenir à la cellule). Les contrôles dans les cellules sortent de l'ordre de tabulation. `navigate(position,
  déplacement, page?)` et `keepRow(ligne, item?)` le servent. Types `CellPosition`, `GridMove`.
- Redimensionnement : `defaultDimensions.allowResize` (colonnes et, sauf avis contraire de
  `headerDimensions.allowResize`, en-têtes de ligne), bornes `minPixelWidth` (40 par défaut) et `maxPixelWidth`.
  `setColumnWidth(item | undefined, largeur)` ; la fenêtre porte `resizable` et `headerResizable`.
  `observeViewport` gère le glisser du bord droit et `Alt` + flèches gauche/droite.
- Groupes au défilement : l'en-tête du groupe en cours reste sous les lignes épinglées (`row.stuckAt`,
  appliqué par `rowAttributes`), tant qu'il reste la moitié de la zone pour défiler.
- `GridError` : `code` vaut `missing-primary-key`, `invalid-record-key`, `duplicate-record-key` ou
  `duplicate-data-field`. Une clé est une chaîne non vide ou un nombre fini ; `1` et `'1'` sont la même clé.
- Pour les moteurs de rendu : `viewportAttributes`, `canvasAttributes`, `rowAttributes`, `headerAttributes`,
  `cellAttributes` (rôles ARIA, classes, géométrie), type `ElementAttributes`.
- Entrée `transposed-grid-core/dom` : `applyAttributes(element, attributs)` (conserve les classes et styles de la
  page) et `observeViewport(element, grid)` (taille, défilement, ligne qui a le focus ; renvoie la fonction d'arrêt).
- Types : `RecordKey`, `GridOptions`, `GridViewport`, `GridWindow`, `WindowRow` (union selon `kind` :
  `FieldWindowRow`, `GroupWindowRow`), `WindowColumn`, `Row`, `Group`, `GroupToggledEvent`, `DimensionSettings`,
  `RowDimensionSettings`, `ColumnDimensionSettings`, `TransposedGrid`.

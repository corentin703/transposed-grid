# Migrer vers le nouveau `<transposed-grid>`

Référence : l'ancien composant Stencil (`transposed-grid` 1.x, commit `97d8c06` de ce dépôt). État au jalon 1.

## Pas encore disponible (jalon 2)

Ne pas migrer si vous en dépendez : sélection, édition, templates de case à cocher et d'édition,
barre d'outils, redimensionnement des colonnes, et les évènements et méthodes associés.

## Changements cassants

| Avant | Maintenant | À faire |
|---|---|---|
| `defineCustomElements` depuis `transposed-grid/loader` | exporté par le paquet | changer l'import |
| Largeurs et hauteurs calculées d'après le contenu | déclarées : colonne 150 px, ligne 32 px, en-têtes 200 px | régler `defaultDimensions`, `headerDimensions`, `row.dimensions` |
| Hauteur libre sans `height` | 400 px par défaut | définir `height` ou une hauteur CSS |
| Structure `table` / `tr` / `td` | éléments `div` avec rôles ARIA | revoir les sélecteurs CSS qui en dépendent |
| Tri : valeurs vides mêlées aux autres, objets non triés | vides à la fin, dates triées, texte en ordre naturel (« P2 » avant « P10 ») | rien, sauf si vous comptiez sur l'ancien ordre |
| Éléments `item-cell`, `default-cell-template`… | non publiés | ne plus les cibler |
| `data-data-field` sur chaque cellule | sur la ligne (`.grid_row`) ; la cellule garde `data-primary-key` | cibler `[data-data-field="x"] [data-primary-key="A"]` |
| Dates affichées avec `toUTCString()` | `String(date)`, donc en heure locale | passer une chaîne déjà formatée |
| Type global `HTMLTransposedGridElement` | `TransposedGridElement`, exporté par le paquet | changer le type |
| Tableau `items` copié à chaque rendu | modifié sur place, il n'est pas relu | affecter un nouveau tableau |

Le rendu est asynchrone : attendre `redraw()` ou l'évènement `contentRendered` avant de lire le DOM. Avec une CSP
stricte, fournir un nonce (voir `packages/element/README.md`).

Les attributs `primary-key`, `height`, `striped` et `table-class` restent acceptés. Les variables
`--transposed-table-*` des fonctions présentes sont lues ; celles de la sélection, des cellules modifiées et des
cases à cocher reviendront au jalon 2.

Une donnée invalide ne lève plus d'exception dans la page : elle est signalée par `console.error`.

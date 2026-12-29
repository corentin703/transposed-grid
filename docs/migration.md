# Migrer vers le nouveau `<transposed-grid>`

Référence : l'ancien composant Stencil (`transposed-grid` 1.x, commit `97d8c06` de ce dépôt). État au jalon 2.

## Couverture

Les fonctions de l'ancien composant sont reprises (jalon 2). `allowHeaderFiltering` et
`focusedRowPrimaryKeyValue` restent sans effet, comme avant.

## Changements cassants

| Avant | Maintenant | À faire |
|---|---|---|
| `defineCustomElements` depuis `transposed-grid/loader` | exporté par le paquet | changer l'import |
| `transposed-grid-react` 1.x : composant React autour du web component | 2.0 : hook `useTransposedGrid`, headless ; vous écrivez le rendu | réécrire le rendu, ou utiliser le web component `transposed-grid` directement |
| Largeurs et hauteurs calculées d'après le contenu | déclarées : colonne 150 px, ligne 32 px, en-têtes 200 px | régler `defaultDimensions`, `headerDimensions`, `row.dimensions` |
| Hauteur libre sans `height` | 400 px par défaut | définir `height` ou une hauteur CSS |
| Structure `table` / `tr` / `td` | éléments `div` avec rôles ARIA | revoir les sélecteurs CSS qui en dépendent |
| Tri : valeurs vides mêlées aux autres, objets non triés | vides à la fin, dates triées, texte en ordre naturel (« P2 » avant « P10 ») | rien, sauf si vous comptiez sur l'ancien ordre |
| Édition : `Échap` validait la saisie | `Échap` l'abandonne | rien |
| Édition : toute valeur saisie devenait du texte | le type est conservé ; les objets exigent `editionCellTemplate` | ajuster le code qui lisait du texte |
| `focus` d'un template d'édition : `focusInput()` | `focus` renvoyé par le template, appelé à l'ouverture | adapter les éditeurs personnalisés |
| `editing.texts` écrasés par l'anglais ; `confirmDelete` | libellés respectés ; `confirmDelete` sans effet (pas de suppression) | rien |
| Chaque contrôle d'une cellule était dans l'ordre de tabulation | la grille est une seule étape de tabulation ; `Entrée` ou `F2` atteint le contrôle | rien |
| Poignées de redimensionnement dans chaque cellule | bord droit de la colonne, ou `Alt+←/→` | ne plus cibler `.column-resizer` |
| Éléments `item-cell`, `default-cell-template`… | non publiés | ne plus les cibler |
| `data-data-field` sur chaque cellule | sur la ligne (`.grid_row`) ; la cellule garde `data-primary-key` | cibler `[data-data-field="x"] [data-primary-key="A"]` |
| Dates affichées avec `toUTCString()` | `String(date)`, donc en heure locale | passer une chaîne déjà formatée |
| Type global `HTMLTransposedGridElement` | `TransposedGridElement`, exporté par le paquet | changer le type |
| Tableau `items` copié à chaque rendu | modifié sur place, il n'est pas relu | affecter un nouveau tableau |

Le rendu est asynchrone : attendre `redraw()` ou l'évènement `contentRendered` avant de lire le DOM. Avec une CSP
stricte, fournir un nonce (voir `packages/element/README.md`).

Les attributs `primary-key`, `height`, `striped` et `table-class` restent acceptés. Les variables
`--transposed-table-*` restent lues ; vérifiez le rendu si vous en surchargiez beaucoup.

Une donnée invalide ne lève plus d'exception dans la page : elle est signalée par `console.error`.

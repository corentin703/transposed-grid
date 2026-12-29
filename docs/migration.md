# Migrer vers le nouveau `<transposed-grid>`

Référence : la branche `dev` de l'ancien composant Stencil. État au jalon 1.

## Pas encore disponible (jalon 2)

Ne pas migrer si vous en dépendez : tri, sélection, édition, templates de cellule et de case à cocher,
barre d'outils, redimensionnement des colonnes, et les évènements et méthodes associés.

## Changements cassants

| Avant | Maintenant | À faire |
|---|---|---|
| `defineCustomElements` depuis `transposed-grid/loader` | exporté par le paquet | changer l'import |
| Largeurs et hauteurs calculées d'après le contenu | déclarées : colonne 150 px, ligne 32 px, en-têtes 200 px | régler `defaultDimensions`, `headerDimensions`, `row.dimensions` |
| Hauteur libre sans `height` | 400 px par défaut | définir `height` ou une hauteur CSS |
| Structure `table` / `tr` / `td` | éléments `div` avec rôles ARIA | revoir les sélecteurs CSS qui en dépendent |
| Éléments `item-cell`, `default-cell-template`… | non publiés | ne plus les cibler |

Une donnée invalide ne lève plus d'exception dans la page : elle est signalée par `console.error`.

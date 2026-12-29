# transposed-grid

Grille transposée **headless** et virtualisée : un enregistrement par colonne, un champ par ligne. Pensée pour
comparer des données techniques.

Documentation et démos : `make site` (en ligne après publication).

État : défilement, tri, sélection, édition avec validation, groupes repliables, lignes épinglées, cellules au rendu libre, comparaison à une référence, clavier, barre d'outils, redimensionnement des colonnes.

| Paquet | Contenu |
|---|---|
| [`core`](packages/core/README.md) | modèle et état, sans framework |
| [`element`](packages/element/README.md) | web component `<transposed-grid>` |
| [`react`](packages/react/README.md) | hook `useTransposedGrid` |
| [`angular`](packages/angular/README.md) | `injectTransposedGrid` et directives |

## Essayer

Avec [devenv](https://devenv.sh) :

```sh
make setup   # installe et compile
make dev     # JavaScript : 5301, React : 5302, Angular : 5303 (onglets en haut de page)
make stop
make check   # la même vérification que la CI
```

## Organisation

```
packages/   la bibliothèque
examples/   une application par intégration, sur les mêmes données fictives
e2e/        le scénario navigateur commun aux trois exemples
docs/       conception et guide de migration
plans/      jalons
```

Cahier des charges : [`BIBLE.md`](BIBLE.md). Avancement : [`STATUS.md`](STATUS.md).

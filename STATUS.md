# STATUS

> À mettre à jour à chaque fin de phase. Seul le code vérifié fait foi.

**Plan actif** : `plans/jalon-1.md` (**brouillon, à valider**).

## État

- Environnement devenv et harnais en place.
- Code existant (`transposed-grid/`, `transposed-grid-react/`, `exemples/`) : référence fonctionnelle, à remplacer.
- `make check` couvre seulement : format Nix, compilation et tests navigateur de la grille existante.

## Défauts connus de l'existant (hors `make check`)

- Tests unitaires : les 5 suites échouent.
- Lint : ESLint 9 ne lit pas `.eslintrc.json`.
- Wrapper React : ne compile pas (`transposed-grid` seulement en `peerDependency`).
- L'exemple React utilise les paquets publiés sur npm, pas les sources locales.
- `_getAlteredData` : valeur d'origine possiblement celle d'un autre enregistrement.
- La compilation réécrit des fichiers suivis (`components.d.ts`, un `readme.md`).

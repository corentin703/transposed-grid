# STATUS

> À mettre à jour à chaque fin de phase. Seul le code vérifié fait foi.

**Plan actif** : `plans/jalon-1.md` (validé le 2026-12-29).

## État

- **Base de travail : branche `dev`** (le travail headless s'y trouve ; `main` est en retard).
- Environnement devenv et harnais en place.
- J1-A1 fait : paquets `core`, `react`, `angular` compilés et lintés ; `react` et `angular` encore vides.
- J1-B1 fait : `createGrid` dans le cœur, testé. Pas encore appelé par un adaptateur.
- TypeScript figé en 6.0 (exigence d'Angular 22).
- Code existant (`transposed-grid/`, `transposed-grid-react/`, `exemples/`) : référence fonctionnelle, à remplacer.
- `make check` couvre : format Nix, nouveaux paquets, compilation et tests navigateur de la grille existante.

## Défauts connus de l'existant (hors `make check`, revérifiés sur `dev`)

- Tests unitaires : les 5 suites échouent.
- Lint : `npm run lint` échoue (ESLint 9, configuration à l'ancien format).
- Les libellés d'édition personnalisés sont écrasés par l'anglais.
- Wrapper React : ne compile pas (`transposed-grid` seulement en `peerDependency`).
- L'exemple React utilise les paquets publiés sur npm, pas les sources locales.
- `_getAlteredData` : valeur d'origine possiblement celle d'un autre enregistrement.
- La compilation réécrit des fichiers suivis (`components.d.ts`, un `readme.md`).

# STATUS

> À mettre à jour à chaque fin de phase. Seul le code vérifié fait foi.

**Plan actif** : `plans/jalon-1.md` (validé le 2026-12-29).

## État

- **Base de travail : branche `dev`** (`main` est en retard).
- J1 implémenté : cœur virtualisé, web component, adaptateurs React et Angular (lecture seule), trois exemples.
- Parcours commun `e2e/grid.spec.ts` : 9 combinaisons exemple × navigateur (Chromium, Firefox, WebKit de Nix).
  `@playwright/test` doit rester à la version de `playwright-driver` (`$PLAYWRIGHT_VERSION`).
- Mesure locale du défilement (2026-12-29, Chromium sans affichage, 8 cœurs, 10 000 items × 201 champs,
  240 images) : aucune tâche > 50 ms sur les trois exemples, 95 % des images en 16,8 ms au plus, 338 cellules.
- La CI GitHub n'a encore jamais tourné (rien n'est poussé).
- TypeScript figé en 6.0 (exigence d'Angular 22).
- Code existant (`transposed-grid/`, `transposed-grid-react/`, `exemples/`) : référence fonctionnelle, à remplacer.

Lancer un exemple : `npm run build`, puis `npx vite examples/vanilla` (ou `react`, `angular`).

## Défauts connus de l'existant (hors `make check`, revérifiés sur `dev`)

- Tests unitaires : les 5 suites échouent.
- Lint : `npm run lint` échoue (ESLint 9, configuration à l'ancien format).
- Les libellés d'édition personnalisés sont écrasés par l'anglais.
- Wrapper React : ne compile pas (`transposed-grid` seulement en `peerDependency`).
- L'exemple React utilise les paquets publiés sur npm, pas les sources locales.
- `_getAlteredData` : valeur d'origine possiblement celle d'un autre enregistrement.
- La compilation réécrit des fichiers suivis (`components.d.ts`, un `readme.md`).

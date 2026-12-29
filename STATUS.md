# STATUS

> À mettre à jour à chaque fin de phase. Seul le code vérifié fait foi.

**Plan actif** : `plans/jalon-3.md` (les jalons 1 et 2 sont terminés).

## État

- **Base de travail : branche `dev`** (`main` est en retard).
- J1 implémenté : cœur virtualisé, web component, adaptateurs React et Angular, trois exemples.
- Jalon 2 terminé : tri, sélection, édition, rendu libre des cellules, clavier, barre d'outils, redimensionnement.
- Jalon 3 : comparaison, site (`site/`, `make site`) et exigences de production faits. Restent la publication du
  site (accord pour pousser) et npm (après la fin du développement).
- **À trancher** : `LICENSE` est la LGPL-3.0, les quatre `package.json` et l'ancienne version npm disent MIT.
- Non vérifié : lecteur d'écran réel, redimensionnement au doigt (écran tactile), CI GitHub.
- Types du web component : résolution `bundler` requise (les fichiers de Stencil n'ont pas d'extensions).
- `npm audit` : 7 alertes dans l'outillage du site (svgo, via Astro) ; aucune dans les paquets publiés.
- Parcours commun `e2e/grid.spec.ts` : 9 combinaisons exemple × navigateur (Chromium, Firefox, WebKit de Nix).
  `@playwright/test` doit rester à la version de `playwright-driver` (`$PLAYWRIGHT_VERSION`).
- Mesure locale du défilement (2026-12-30, Chromium sans affichage, 8 cœurs, 10 000 items × 201 champs,
  240 images) : aucune tâche > 50 ms sur les trois exemples, 95 % des images en 17,5 ms au plus, 336 cellules.
- La CI GitHub n'a encore jamais tourné (rien n'est poussé).
- Web component écrit avec Stencil 4 (demande du 2026-12-29 : lisibilité).
- TypeScript figé en 6.0 (exigence d'Angular 22).
- Ancien code (Stencil, wrapper React, `exemples/`) supprimé le 2026-12-29. Il reste la référence des fonctions à
  porter : `git show 97d8c06:transposed-grid/src/…`.

Lancer les exemples : `make setup`, puis `make dev`.

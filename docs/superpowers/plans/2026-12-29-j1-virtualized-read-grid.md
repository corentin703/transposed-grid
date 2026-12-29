# J1 — Grille virtualisée en lecture, dans les trois exemples

**But :** afficher et parcourir 10 000 enregistrements × 200 champs avec le web component, React et Angular.
**Architecture :** `core` sans DOM calcule la fenêtre visible ; `element`, `react` et `angular` l'affichent.
**Outils :** TypeScript 6.0, Vitest, Playwright, axe-core, Angular 22, React.
**Conception :** `docs/superpowers/specs/2026-12-29-headless-core-design.md`

## Règles pour chaque tâche
- Test écrit et vu en échec, puis code, puis `make check` vert, case cochée et un commit `J1-<id>: …`. Aucun push.
- Vocabulaire de `dev` : `rows`, `items`, `primaryKey`, `dataField`, `caption`, `groups`, `fixedGroups`.
- Défauts : colonne 150 px, ligne 32 px, en-têtes 200 px, marge de 3 lignes et 3 colonnes.
- README du paquet à jour ; aucune donnée insérée comme HTML.

### Task 0: Mise en place
- Copier ce plan dans `docs/superpowers/plans/` et aligner les cases de `plans/jalon-1.md`.

### Task 1: Cœur : données et clés (remplace `createGrid`)
- `packages/core/src/grid.ts` : `createTransposedGrid<T>(options)` renvoie `setOptions`, `setViewport`, `getWindow`, `toggleGroup`, `subscribe`.
- Erreurs : `invalid-record-key`, `duplicate-record-key`, `duplicate-data-field`, `missing-primary-key`.
- Tests : règles de clés de J1-B1 reprises ; sans `rows`, champs déduits du premier item ; `items: []` sans erreur.

### Task 2: Cœur : virtualisation
- `getWindow()` renvoie `{ rows, columns, totalWidth, totalHeight }`, même référence tant que rien ne change.
- Colonne : `{ key, item, left, width, index }`. Ligne : `{ kind: 'field' | 'group', id, dataField?, caption, top, height, index, pinned }`.
- Tests : bornes en début et fin ; items réduits après un long défilement (position ramenée) ; zone plus étroite qu'une colonne (une colonne reste) ; dimensions min et max ; initialisation < 200 ms et fenêtre < 4 ms sur 10 000 × 200.

### Task 3: Cœur : groupes et lignes épinglées
- Repli, `fixedGroups`, épinglage annulé au-delà de la moitié de la hauteur.
- Tests : groupe replié ; ligne citant un groupe inconnu (traitée sans groupe) ; 200 lignes sans groupe qui défilent.

### Task 4: Web component (`packages/element`)
- `TransposedGridElement`, `defineCustomElements()`, style par `adoptedStyleSheets`, rôles et rangs ARIA.
- Propriétés : `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `height`, `striped`, `defaultDimensions`, `headerDimensions`, `tableClass`.
- `groupToggled`, `contentRendered`, `redraw()`.
- Tests : propriétés posées avant l'enregistrement conservées ; conteneur de taille nulle puis redimensionné ; valeur `<img onerror>` affichée en texte ; retrait sans écouteur restant ; import sous Node.
- Commence `docs/migration.md`.

### Task 5: Adaptateur React
- `useTransposedGrid(options)` : `visibleRows`, `visibleColumns`, `viewportProps()`, `canvasProps()`, `rowProps(row)`, `headerProps(row)`, `cellProps(row, column)`, `toggleGroup(name)`.
- Tests : rendu réel, défilement, changement d'`items`, démontage, mode strict.
- Petit écart avec l'exemple validé : la clé est `row.id` et un en-tête de groupe a `kind: 'group'`.

### Task 6: Adaptateur Angular
- `injectTransposedGrid(() => options)` avec les signaux `visibleRows`, `visibleColumns` ; directives `tgViewport`, `tgCanvas`, `tgRow`, `tgHeader`, `tgCell`.
- Tests : les mêmes cas que React, avec `TestBed` sans zone.
- À vérifier d'abord : l'outil qui compile les signaux d'Angular sous Vitest.

### Task 7: Exemples et parcours commun
- `examples/shared/pumps.ts` : données fictives reproductibles ; `examples/{vanilla,react,angular}`.
- `e2e/grid.spec.ts` sur les trois : première cellule, défilement jusqu'à la dernière, repli d'un groupe, axe-core, 1 000 cellules au plus dans le DOM.
- Chromium, Firefox et WebKit fournis par Nix, à la même version que `@playwright/test`.
- Mesure locale du défilement (tâches > 50 ms) notée dans `STATUS.md`.

## Points à surveiller en relecture
- Items remplacés pendant un défilement, conteneur masqué, colonne plus large que l'écran, groupe inconnu, propriétés posées trop tôt.

## Ensuite (plans séparés)
- J2 : tri, sélection, édition, templates, barre d'outils, redimensionnement, clavier.
- J3 : écarts mis en évidence, site de démo, contrôles de production, publication.

## Exécution
- Je recommande de tout faire moi-même dans cette session, avec une relecture indépendante à la fin : les tâches s'enchaînent étroitement. Autre option : un sous-agent et une relecture par tâche, plus coûteux.

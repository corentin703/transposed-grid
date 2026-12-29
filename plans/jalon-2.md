# J2 — Interactions (grandes lignes, à détailler à l'ouverture)

Chaque case : cœur, puis les deux adaptateurs, les trois exemples et le scénario commun (parité).

- [x] J2-A : tri des enregistrements — preuve : `packages/core/src/sort.ts`, `sort.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-B : sélection, cases à cocher personnalisables comprises — preuve : `packages/core/src/selection.ts`, `selection.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-C : édition en cellule et validation (déroulé : `docs/edition.md`) — preuve : `packages/core/src/editing.ts`, `editing.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-D : rendu personnalisé des cellules — preuve : `packages/element/src/components/transposed-grid/cell-templates.ts`, `e2e/grid.spec.ts`
- [x] J2-E : clavier et accessibilité — preuve : `packages/core/src/keyboard.ts`, `navigation.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-F : barre d'outils (web component ; en React et Angular, l'application écrit la sienne) — preuve : `transposed-grid.tsx`, `transposed-grid.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-G : redimensionnement des colonnes — preuve : `packages/core/src/resize.ts`, `resize.spec.ts`, `e2e/grid.spec.ts`

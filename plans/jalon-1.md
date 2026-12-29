# J1 — Socle headless

Référence : `BIBLE.md` §2 et §3. Une case = une tâche = un commit `J1-<id>: …`.

- [x] J1-A1 : espace de travail (`packages/core`, `react`, `angular`), TypeScript strict, Vitest, lint, branchés sur `make check` — preuve : `scripts/ci.sh:12`, `package.json:5`
- [x] J1-B1 : premier modèle du cœur (`createGrid`), remplacé par J1-T1
- [x] J1-T1 : cœur, données et clés — preuve : `packages/core/src/grid.ts`, `grid.spec.ts`
- [x] J1-T2 : cœur, virtualisation — preuve : `packages/core/src/layout.ts`, `layout.spec.ts`
- [x] J1-T3 : cœur, groupes et lignes épinglées — preuve : `packages/core/src/groups.ts`, `groups.spec.ts`
- [x] J1-T4 : web component — preuve : `packages/element/src/element.ts`, `element.spec.ts`
- [x] J1-T5 : adaptateur React — preuve : `packages/react/src/use-transposed-grid.ts`, `use-transposed-grid.spec.tsx`
- [x] J1-T6 : adaptateur Angular — preuve : `packages/angular/src/directives.ts`, `inject-transposed-grid.spec.ts`
- [x] J1-T7 : exemples et parcours commun — preuve : `e2e/grid.spec.ts`, `examples/`, `scripts/ci.sh`

Détail : `docs/superpowers/plans/2026-12-29-j1-virtualized-read-grid.md`. Suite : `plans/jalon-2.md`, `plans/jalon-3.md`.

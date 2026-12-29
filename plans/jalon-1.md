# J1 — Socle headless

Référence : `BIBLE.md` §2 et §3. Une case = une tâche = un commit `J1-<id>: …`.

- [x] J1-A1 : espace de travail (`packages/core`, `react`, `angular`), TypeScript strict, Vitest, lint, branchés sur `make check` — preuve : `scripts/ci.sh:12`, `package.json:5`
- [x] J1-B1 : modèle du cœur : champs, enregistrements, clé primaire — preuve : `packages/core/src/grid.ts:58`, `packages/core/src/grid.spec.ts`
  (branchement réel : appelé par les adaptateurs à partir de J1-C1)
- [ ] J1-B2 : groupes de champs, repliables
- [ ] J1-C1 : adaptateur React
- [ ] J1-C2 : adaptateur Angular
- [ ] J1-D1 : exemples React, Angular et JS sur les mêmes fiches fictives
- [ ] J1-D2 : scénario Playwright + axe-core commun aux trois exemples

Suite : `plans/jalon-2.md` (interactions), `plans/jalon-3.md` (vitrine).

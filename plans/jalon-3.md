# J3 — Vitrine (grandes lignes, à détailler à l'ouverture)

- [x] J3-A : comparaison : écarts mis en évidence, « uniquement les différences » (validé le 2026-12-29) — preuve : `packages/core/src/comparison.ts`, `comparison.spec.ts`, `e2e/grid.spec.ts`
- [x] J3-B : site de démo et documentation — preuve : `site/`, `e2e/site.spec.ts`
- [ ] J3-C : publication du site — prête (`scripts/publish-site.sh`, ancienne documentation sous `/archive/`) ; (BLOCKED: pousser attend l'accord)
- [x] J3-D0 : exigences de production vérifiées (conception §10) — preuve : `scripts/release-check/`, `*.perf.spec.ts`, `transposed-grid.spec.ts`, `CHANGELOG.md`
- [ ] J3-D : publication npm. `transposed-grid` (1.0.2) et `transposed-grid-react` (1.0.3) sont déjà les nôtres. Noms validés le 2026-12-30 et appliqués, en 2.0.0 : ces deux-là, `transposed-grid-core` et `transposed-grid-angular`. Reste : publier, après la fin du développement (décidé le 2026-12-30 ; paquets encore `private`) ; licence à trancher
- [x] J3-E : retrait de l'ancien code — fait en avance, le 2026-12-29

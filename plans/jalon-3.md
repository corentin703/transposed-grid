# J3 — Showcase

- [x] J3-A: comparison: highlighted differences, "only differences" (approved on 2026-12-29) — proof: `packages/core/src/comparison.ts`, `comparison.spec.ts`, `e2e/grid.spec.ts`
- [x] J3-B: demo site and documentation — proof: `site/`, `e2e/site.spec.ts`
- [x] J3-C: site publication (previous documentation under `/archive/`) — proof: `scripts/publish-site.sh`, branch `gh-pages`
- [x] J3-D0: production requirements checked (design §10) — proof: `scripts/release-check/`, `*.perf.spec.ts`, `transposed-grid.spec.ts`, `CHANGELOG.md`
- [ ] J3-D: npm publication. `transposed-grid` (1.0.2) and `transposed-grid-react` (1.0.3) are already ours. Names approved on 2026-12-30 and applied, at 2.0.0: those two, `transposed-grid-core` and `transposed-grid-angular`. Left: publish, once development is finished (decided on 2026-12-30; packages still `private`); licence to decide
- [x] J3-E: removal of the old code — done early, on 2026-12-29

# J1 — Headless foundation

Reference: `BIBLE.md` §2 and §3. One box = one task = one commit `J1-<id>: …`.

- [x] J1-A1: workspace (`packages/core`, `react`, `angular`), strict TypeScript, Vitest, lint, wired into `make check` — proof: `scripts/ci.sh:12`, `package.json:5`
- [x] J1-B1: first model of the core (`createGrid`), replaced by J1-T1
- [x] J1-T1: core, data and keys — proof: `packages/core/src/grid.ts`, `grid.spec.ts`
- [x] J1-T2: core, virtualization — proof: `packages/core/src/layout.ts`, `layout.spec.ts`
- [x] J1-T3: core, groups and pinned rows — proof: `packages/core/src/groups.ts`, `groups.spec.ts`
- [x] J1-T4: web component — proof: `packages/element/src/components/transposed-grid/`
- [x] J1-T5: React adapter — proof: `packages/react/src/use-transposed-grid.ts`, `use-transposed-grid.spec.tsx`
- [x] J1-T6: Angular adapter — proof: `packages/angular/src/directives.ts`, `inject-transposed-grid.spec.ts`
- [x] J1-T7: examples and shared scenario — proof: `e2e/grid.spec.ts`, `examples/`, `scripts/ci.sh`

Design: `docs/design.md`. Next: `plans/jalon-2.md`, `plans/jalon-3.md`.

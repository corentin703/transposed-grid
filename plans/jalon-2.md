# J2 — Interactions

Each box: core, then the two adapters, the three examples and the shared scenario (parity).

- [x] J2-A: record sorting — proof: `packages/core/src/sort.ts`, `sort.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-B: selection, custom checkboxes included — proof: `packages/core/src/selection.ts`, `selection.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-C: cell editing and validation (flow: `docs/edition.md`) — proof: `packages/core/src/editing.ts`, `editing.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-D: custom cell rendering — proof: `packages/element/src/components/transposed-grid/cell-templates.ts`, `e2e/grid.spec.ts`
- [x] J2-E: keyboard and accessibility — proof: `packages/core/src/keyboard.ts`, `navigation.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-F: toolbar (web component; in React and Angular, the application writes its own) — proof: `transposed-grid.tsx`, `transposed-grid.spec.ts`, `e2e/grid.spec.ts`
- [x] J2-G: column resizing — proof: `packages/core/src/resize.ts`, `resize.spec.ts`, `e2e/grid.spec.ts`

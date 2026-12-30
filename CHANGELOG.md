# Changelog

Semantic versioning. The four packages share their version.

## 2.0.0 (not published)

Complete rewrite. See [`docs/migration.md`](docs/migration.md) for the breaking changes.

- Headless core with no framework (`transposed-grid-core`), virtualized on both axes.
- `transposed-grid` web component (Stencil 4); `transposed-grid-react` becomes a headless hook; new
  `transposed-grid-angular` adapter.
- Sorting, selection, editing with validation, toolbar, free cell rendering, collapsible and pinned groups.
- Comparison against a reference and "only differences".
- Full keyboard support (one tab stop) and column resizing.
- Group headers and checkboxes (top, bottom or both) stay in sight while scrolling.
- Theme variables renamed to `--transposed-grid-*`; the 1.x names still work.

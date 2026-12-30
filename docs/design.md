# Design — virtualized headless core

Date: 2026-12-29. Status: **approved**. "`dev`" here means the old code, at commit `97d8c06`.
"(my choice)" marks a decision I propose that was not discussed.

## 1. Intent

A showcase of skills, from a real need: comparing technical data in an MES, with thousands of records. The library
must be **usable in production** in real projects.

## 2. Goals and limits

**Goals**
- Vertical grid (one record per column, one field per row), virtualized on both axes.
- Core without a DOM; web component independent of any framework; headless React and Angular adapters.
- `<transposed-grid>` API roughly backward compatible with `dev`, with a migration guide.
- Everything is tested; a demo pleasant to read and to use.

**Out of scope**: server and remote pagination (everything is in memory), adding and deleting records, header filtering
(declared in `dev`, never implemented), other frameworks.

**What would be a failure**: rendering that slows down with the number of records; an adapter imposing its HTML or
style; an API break missing from the migration guide.

## 3. Approaches

| Approach | For | Against |
|---|---|---|
| Hybrid: keep the Stencil component, extract the logic, wrap | Backward compatibility almost free | Virtualizing means rewriting the rendering; nothing headless for React and Angular |
| New core, React and Angular wrap the web component | A single rendering | No longer headless |
| **New core, web component and adapters on top (chosen)** | Virtualization written once; truly headless; standalone component | Three renderings to keep at parity |

## 4. Architecture

```
core ── element   <transposed-grid>, Stencil, runtime included, ready to use
     ├─ react     hook, the user writes the HTML
     └─ angular   injection function and directives, the user writes the HTML
```

| Package | Does | Does not |
|---|---|---|
| `core` | data, sorting, groups, selection, editing, dimensions, visible window | DOM, style, framework |
| `element` | display, cell recycling, templates, toolbar, default style | business logic |
| `react`, `angular` | framework binding, area measurement, accessibility attributes and geometry | imposed HTML, decorative style |

## 5. Core

### Vocabulary
That of `dev` everywhere: `rows` (fields), `items` (records), `primaryKey`, `dataField`, `caption`, `groups`,
`fixedGroups`.

### Contract
`createTransposedGrid(options)` returns a controller:
- `setOptions`, `subscribe`;
- `setViewport({ scrollLeft, scrollTop, width, height })`;
- `getWindow()`: visible rows (field or group header, position, height, pinned or not), visible columns (`key`, `item`,
  position, width, rank), total dimensions;
- actions: sorting, selection, editing (start, change, validate, cancel), collapsing a group, column width;
- cancellable events, same payloads as in `dev`.

The core **never** builds every cell: a cell only exists within the visible window.
`createGrid`, written in J1-B1, does the opposite (2 million cells for 10,000 × 200) and uses another vocabulary: **it
is to be replaced**. Its rules on keys (missing, invalid, duplicate) and their tests stay.

### Virtualization and dimensions
- **Declared** sizes, never measured from the content. Defaults (my choice): column 150 px, row 32 px, header column
  200 px; overridden by `defaultDimensions`, `headerDimensions` and `row.dimensions`, bounded by the min and max.
- Column resizing kept (`allowResize`).
- Rendering margin around the window (my choice): 3 rows and 3 columns.
- As in `dev`, ungrouped rows then fixed groups stay on top. (my choice) If they exceed half of the available height,
  they scroll with the rest, otherwise a grid without groups would not scroll.
- The cell being edited stays rendered, even outside the window.
- The scrolling area needs a height (`height` for the element, CSS for the adapters).

### Behaviours kept from `dev`
- Sorting by clicking the header, alternating ascending then descending, according to `allowSorting`. With explicit
  `rows`, `allowSorting` is declared per row. (my choice) Empty values go last.
- Selection `none`, `single`, `multiple`, "select all", `selectAction`.
- Editing on click or double click, `Tab`, `Enter`, `Escape`, validation, `optionRowName`.
- Without `rows`, fields are inferred from the first record.
- Errors: missing or duplicate primary key, with a stable code.

### Defects fixed, not reproduced
- The original value of a change comes from the right record.
- Provided edit captions are no longer overwritten with English.
- The dummy delete button is gone.

## 6. `<transposed-grid>` web component

- **Properties**: `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `editing`, `selection`, `height`, `toolbar`,
  `toolbarTemplate`, `checkboxTemplate`, `allowSorting`, `allowHeaderFiltering` (accepted, no effect), `striped`,
  `defaultDimensions`, `headerDimensions`, `tableClass`, `focusedRowPrimaryKeyValue` (accepted, no effect, as in
  `dev`).
- **Events**: `itemClick`, `itemDoubleClick`, `itemHovering`, `itemContextMenu`, `headerClick`, `headerContextMenu`,
  `editionStarted`, `editionValidation`, `editionEnded`, `save`, `cancel`, `itemSelectionChange`, `groupToggled`,
  `contentRendered`.
- **Methods**: `saveEdit`, `cancelEdit`, `redraw` (they return a promise).
- **Registration**: `defineCustomElements()`.
- **Templates**: same signatures, with `constructor`, `destructor`, `focus`. They are called each time a cell enters
  the window, so more often than before.
- **Written with Stencil** (decided on 2026-12-29, for readable code).
- **Style**: no Shadow DOM; a `<style>` element inserted by Stencil. A strict Content Security Policy needs a nonce
  (`setNonce` or `<meta name="csp-nonce">`). Theme variables are `--transposed-grid-*`, the 1.x
  `--transposed-table-*` names still working, and the main classes (`.cell_header`, `.cell-selected`,
  `.cell-striped`, `.cell-updated`, `.group_header`, `.table_container`) are kept.

### Expected breaks (migration guide, `docs/migration.md`)
- No more automatic sizing from the content.
- The `table` / `tr` / `td` structure goes: CSS selectors relying on it need review.
- Internal elements (`item-cell`, `default-cell-template`, `grid-toolbar`…) are no longer published.
- Templates are called more often: they must keep no state.

The guide is completed in the same commit as any break discovered later.

## 7. Adapters

Shape approved on 2026-12-29:

```tsx
const grid = useTransposedGrid({ rows, items, primaryKey: 'ref' });
// grid.visibleRows, grid.visibleColumns, grid.viewportProps(), grid.canvasProps(),
// grid.rowProps(row), grid.headerProps(row), grid.cellProps(row, column)
```

```ts
protected readonly grid = injectTransposedGrid(() => ({ rows, items: this.items(), primaryKey: 'ref' }));
// <div [tgViewport]="grid"> <div tgCanvas> <div [tgRow]="row"> <div tgHeader> <div [tgCell]="column">
```

Options change reactively. Events are functions in the options (`onSave`, etc.). (my choice)

## 8. Accessibility

`role="grid"`, `aria-rowcount`, `aria-colcount` and real ranks despite virtualization; visible focus, kept while
scrolling; axe-core check. Arrow key navigation comes in J2.

## 9. Performance (my choice, figures to approve)

Reference set: 10,000 records × 200 fields in 10 groups, 1280 × 720 window.

| Measure | Threshold | Check |
|---|---|---|
| Cells in the DOM | 1,000 at most | browser, in `make check` |
| Core initialization | < 200 ms | unit test |
| Window computation while scrolling | < 4 ms | unit test |
| Sorting a field | < 100 ms | unit test |
| Scrolling | no task over 50 ms | local measurement, noted in `STATUS.md` |

Duration thresholds are multiplied by 3 in CI, to avoid failures due to the machine.

## 10. Production requirements (my choice)

| Requirement | Check |
|---|---|
| Semantic versioning and changelog | `CHANGELOG.md`, checked on publication |
| The published package installs and works | a test installing the archive (`npm pack`) in a blank project |
| Framework versions still maintained, not only the latest | the same test on the oldest announced |
| No data interpreted as HTML | test with values containing markup |
| No memory leak: templates destroyed, listeners removed | test after scrolling and removing the element |
| Importable without a DOM (server rendering) | import test under Node |
| Browsers: last two versions of Chrome, Edge, Firefox and Safari | browser scenario on Chromium, Firefox and WebKit |
| A failing template does not break the grid | test; the error is reported in the console |

The performance thresholds (§9) and accessibility (§8) are part of them. Publication only happens once these checks
are green.

## 11. Tests

Unit tests on the core; integration of `element`, `react` and `angular` in a simulated DOM; one Playwright and
axe-core scenario on the three examples; a type check of the public surface taken from `dev`.

## 12. Left to the implementer

Internal file layout, state structure, recycling strategy, names of new classes, tooling of the Angular example.

## 13. Open, not blocking milestone 1

npm publication names. Proposal: the element stays `transposed-grid`, at version 2. The demo site and the highlighting
of differences belong to milestone 3.

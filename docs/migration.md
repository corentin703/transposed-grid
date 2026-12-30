# Migrating to the new `<transposed-grid>`

From the previous Stencil component (`transposed-grid` 1.x, commit `97d8c06` of this repository) to 2.0.

## Coverage

The features of the previous component are all there. `allowHeaderFiltering` and `focusedRowPrimaryKeyValue` have no
effect, as before.

## Breaking changes

| Before | Now | What to do |
|---|---|---|
| `defineCustomElements` from `transposed-grid/loader` | exported by the package | change the import |
| `transposed-grid-react` 1.x: React component around the web component | 2.0: headless `useTransposedGrid` hook; you write the rendering | rewrite the rendering, or use the `transposed-grid` web component directly |
| Widths and heights computed from the content | declared: column 150 px, row 32 px, headers 200 px | set `defaultDimensions`, `headerDimensions`, `row.dimensions` |
| Free height without `height` | 400 px by default | set `height` or a CSS height |
| `table` / `tr` / `td` structure | `div` elements with ARIA roles | review the CSS selectors relying on it |
| Sorting: empty values mixed in, objects left unsorted | empties last, dates sorted, natural text order ("P2" before "P10") | nothing, unless you relied on the old order |
| Editing: `Escape` validated the input | `Escape` discards it | nothing |
| Editing: every typed value became text | the type is kept; objects need `editionCellTemplate` | adjust code expecting text |
| `focus` of an edit template: `focusInput()` | `focus` returned by the template, called on opening | adapt custom editors |
| `editing.texts` overwritten with English; `confirmDelete` | captions respected; `confirmDelete` has no effect (no deletion) | nothing |
| Every control in a cell was in the tab order | the grid is one tab stop; `Enter` or `F2` reaches the control | nothing |
| Resize handles in every cell | right edge of the column, or `Alt` + left/right | stop targeting `.column-resizer` |
| `item-cell`, `default-cell-template`… elements | not published | stop targeting them |
| `data-data-field` on every cell | on the row (`.grid_row`); the cell keeps `data-primary-key` | target `[data-data-field="x"] [data-primary-key="A"]` |
| Dates shown with `toUTCString()` | `String(date)`, so local time | pass an already formatted string |
| Global `HTMLTransposedGridElement` type | `TransposedGridElement`, exported by the package | change the type |
| `items` array copied at each render | modified in place, it is not read again | assign a new array |

Rendering is asynchronous: await `redraw()` or the `contentRendered` event before reading the DOM. With a strict CSP,
provide a nonce (see the web component reference). Invalid data no longer throws in the page: it is reported with
`console.error`. The `primary-key`, `height`, `striped` and `table-class` attributes are still accepted.

## Custom themes

### Variables

**Your 1.x variables keep working.** They were named `--transposed-table-*`; the new names are
`--transposed-grid-<part>-<property>`. A new name wins over the old one when both are set, so you can move at your own
pace.

| 1.x name (`--transposed-table-…`) | New name (`--transposed-grid-…`) |
|---|---|
| `bg` | `background` |
| `header-bg` | `header-background` |
| `group-bg` | `group-background` |
| `group-header-padding`, `group-header-font-family`, `group-header-font-size` | `group-padding`, `group-font-family`, `group-font-size` |
| `striped-bg`, `hover-bg`, `selected-bg` | `striped-background`, `hover-background`, `selected-background` |
| `cell-updated-bg`, `cell-updated-color` | `updated-background`, `updated-color` |
| `color`, `border-color`, `font-family`, `font-size`, other `header-*`, `group-color`, `striped-color`, `hover-color`, `selected-color` | same suffix |

Gone, with nothing to set instead: `--transposed-grid-checkbox-padding`, `--transposed-table-section-checkbox-color`.

Several **default** colours changed (selection is now blue, backgrounds are opaque): if your theme only set some
variables, check the rest.

### Class selectors

Your rules win over the component's, which sit in a cascade layer: `.cell-selected { … }` still applies. But some
classes no longer exist, and rules targeting them silently do nothing:

| 1.x class | 2.0 |
|---|---|
| `cell-active` (hovered column) | none: use `:hover`, or the `itemHovering` event |
| `cell-grouped`, `cell-no_grouped`, `cell_header-grouped`, `cell_header-no-grouped` | none: a group is a `.grid_row.group` |
| `cell-sticky`, `cell_header-sticky`, `group_header-sticky`, `cell-hidden` | none: hidden rows are not rendered |
| `cell_header_content`, `cell_header_label`, `group_header_label` | `cell_header`, `group_header` |
| `cell__edit-input`, `cell__editing_<field>`, `cell_header_editing_<field>` | `cell_editor`, `cell-editing`, `[data-data-field="<field>"]` |
| `cell__toolbar`, `cell_toolbar_header` | `cell_selection`, `selection_header` |
| `checkbox-container`, `column-resizer`, `column-resizer-container` | `cell_selection`; no resize element |
| `table-header`, `table-data`, `table-toolbar`, `table_section_container` and the scroll containers | `table_container`, `table-content-container` |

Unchanged: `cell`, `cell_record`, `cell_header`, `group_header`, `cell-selected`, `cell-striped`, `cell-updated`,
`cell-editing`, `toolbar`, `table_container`.

# transposed-grid-core

Headless core of the transposed grid: one item per column, one field per row. The main entry never touches the DOM.

```ts
const grid = createTransposedGrid({
  rows: [{ dataField: 'flow', caption: 'Flow' }],
  items: [{ ref: 'A', flow: 12 }],
  primaryKey: 'ref',
});
grid.subscribe(() => render(grid.getWindow()));
grid.setViewport({ scrollLeft: 0, scrollTop: 0, width: 800, height: 600 });
```

## Grid

`createTransposedGrid(options)` returns `setOptions`, `setViewport`, `getWindow`, `toggleGroup`, `keepRow`,
`toggleSort`, `subscribe` and the methods listed below. `getWindow` returns the same reference for as long as nothing
visible changes. An item modified in place is not detected: pass a new object, in a new array.

A key is a non-empty string or a finite number; `1` and `'1'` are the same key. `GridError` has a `code`:
`missing-primary-key`, `invalid-record-key`, `duplicate-record-key` or `duplicate-data-field`.

## Features

- **Sorting**: `row.allowSorting` (or the grid-wide `allowSorting` for inferred rows), `row.orderedBy` for the
  initial order, `toggleSort(dataField)` (ascending, then alternating, one field at a time). Empty values stay last;
  the given array is not modified. Window rows carry `sortable` and `sort`. Type `SortOrder`.
- **Comparison**: `comparison: { reference?, onlyDifferences? }`. Cells get `cell-reference` or `cell-different` and
  an `aria-description`. A `comparable: false` row (an identity field) is never marked nor hidden. The reference is
  the first given item by default. `sameValue(a, b)` tells whether two values are considered equal (empties, dates,
  arrays and plain objects by content; `Map`, `Set` and class instances only to themselves). Type
  `ComparisonOptions`.
- **Selection**: `selection: { mode, allowSelectAll?, selectAction?, position?, onSelectionChange? }` adds rows of
  `kind: 'selection'`; columns carry `selected`. `position` is `top` (default), `bottom` or `both`: the checkboxes stay
  in sight there. Methods `getSelection`, `toggleSelection`, `selectAll`, `activate(key, 'click' | 'doubleClick')`;
  `event.canceled = true` refuses a change. Removed items leave the selection. Types `SelectionOptions`,
  `SelectionPosition`, `SelectionState`, `SelectionEvent`, `SelectionMode`, `SelectAction`, `SelectionStatus`,
  `SelectionWindowRow`.
- **Editing**: `editing: { allowUpdating, startEditAction?, optionRowName?, texts?, onValidate?, onStart?, onEnd?,
  onSave?, onCancel? }`, rights refined by `row.editing` then `item[optionRowName]`. Given items are never modified;
  columns carry `item` (with pending changes), `original`, `draft` and `editing`. Methods `startEdit`,
  `setEditValue`, `commitEdit`, `revertEdit`, `undoEdit`, `editNext`, `getChanges`, `saveEdit`, `cancelEdit`. After
  saving, the new values stay on screen until the application provides a new array of items. Types `EditingOptions`,
  `StartEditAction`, `EditorType`, `CellEdit`, `EditEvent`, `EditionResult`, `EditionValidationEvent`,
  `EditionCancelEvent`.
- **Column resizing**: `defaultDimensions.allowResize` (columns and, unless `headerDimensions.allowResize` says
  otherwise, row headers), within `minPixelWidth` (40 by default) and `maxPixelWidth`.
  `setColumnWidth(key | undefined, width)`; the window carries `resizable` and `headerResizable`.
- **Groups while scrolling**: the header of the group in view stays under the pinned rows (`row.stuckAt`, applied by
  `rowAttributes`), as long as half of the area is left to scroll.

## For renderers

- `viewportAttributes`, `canvasAttributes`, `rowAttributes`, `headerAttributes`, `cellAttributes`,
  `editorAttributes`: ARIA roles, class names, geometry. Type `ElementAttributes`.
- `transposed-grid-core/dom`:
  - `observeViewport(element, grid)` follows size and scroll, and handles the keyboard and column resizing; returns
    how to stop.
  - `applyAttributes(element, attributes)` keeps the classes and styles of the host page.
  - `fillEditor`, `readEditor`, `handleEditorKey` wire an editor input (type `EditorActions`).
  - `isControl` recognizes a click on a control placed inside a cell.
- **Keyboard** (nothing to render differently): the ARIA grid pattern, one tab stop, arrows, `Home`/`End` (`Ctrl`:
  first and last cell), `Page Up`/`Page Down`, `Enter`/`F2` (editor, else the control of the cell; header: sort or
  collapse), `Space` (select), `Escape` (back to the cell), `Alt` + left/right (resize). Controls inside cells leave
  the tab order. Served by `navigate(position, move, page?)` and `keepRow(row, item?)`. Types `CellPosition`,
  `GridMove`.

## Types

`RecordKey`, `GridOptions`, `GridViewport`, `GridWindow`, `WindowRow` (union on `kind`: `FieldWindowRow`,
`GroupWindowRow`, `SelectionWindowRow`), `WindowColumn`, `Row`, `Group`, `GroupToggledEvent`, `DimensionSettings`,
`RowDimensionSettings`, `ColumnDimensionSettings`, `TransposedGrid`.

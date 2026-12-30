# transposed-grid-angular

Headless Angular adapter: you write the HTML and CSS, the library provides the visible window, the ARIA roles and the
geometry virtualization needs.

```ts
protected readonly grid = injectTransposedGrid<Pump>(() => ({ rows, items: this.pumps(), primaryKey: 'ref' }));
```

```html
<div [tgViewport]="grid" class="pumps">
  <div tgCanvas>
    @for (row of grid.visibleRows(); track row.id) {
      <div [tgRow]="row">
        <div tgHeader>{{ row.caption }}</div>
        @if (row.kind === 'field') {
          @for (column of grid.visibleColumns(); track column.key) {
            <div [tgCell]="column">{{ column.item[row.dataField] }}</div>
          }
        }
      </div>
    }
  </div>
</div>
```

The scrolling area needs a height (CSS). Your classes and styles are kept. Options of the adapter: `striped` (every
other column gets `cell-striped`), `onGroupToggled`.

- **Sorting**: on a `sortable` row, call `grid.toggleSort(row.dataField)`; `row.sort` is `asc` or `desc`.
- **Selection**: pass `selection`, draw the rows of `kind: 'selection'` with your checkboxes (`column.selected`,
  `row.status`), then call `toggleSelection(key, checked)` and `selectAll(checked)`. Clicking a cell is already wired
  (controls excluded).
- **Editing**: pass `editing`; when `column.editing?.dataField === row.dataField`, put `<input tgEditor />` in the cell
  and show `column.editing.error`. Then `grid.saveEdit()` or `grid.cancelEdit()`; also `grid.startEdit(key, field)`
  and `grid.getChanges()`.
- **Comparison**: pass `comparison`; `tgCell` sets `cell-reference` and `cell-different`, for you to style.
- **Column resizing**: `defaultDimensions: { allowResize: true }`, nothing else to write.
- **Keyboard**: nothing to do, it works as soon as the scrolling area is wired; style
  `[role='gridcell']:focus-visible`.

## Exports

`injectTransposedGrid`, `TransposedGridDirectives` (`TgViewport`, `TgCanvas`, `TgRow`, `TgHeader`, `TgCell`,
`TgEditor`), types `AngularTransposedGrid`, `GridHandle`, `InjectTransposedGridOptions`, `Row`, `Group`, `WindowRow`,
`WindowColumn`.

The publishable package is `dist/`; `exports` points to the source, as `@angular/build:library` expects.

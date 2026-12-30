# transposed-grid-react

Headless React adapter: you write the HTML and CSS, the hook provides the visible window, the ARIA roles and the
geometry virtualization needs.

```tsx
const grid = useTransposedGrid({ rows, items, primaryKey: 'ref' });

<div {...grid.viewportProps()} style={{ ...grid.viewportProps().style, height: 500 }}>
  <div {...grid.canvasProps()}>
    {grid.visibleRows.map((row) => (
      <div key={row.id} {...grid.rowProps(row)}>
        <div {...grid.headerProps(row)}>{row.caption}</div>
        {row.kind === 'field' &&
          grid.visibleColumns.map((column) => (
            <div key={column.key} {...grid.cellProps(row, column)}>{column.item[row.dataField]}</div>
          ))}
      </div>
    ))}
  </div>
</div>
```

The scrolling area needs a height (CSS). A group header has `kind: 'group'`; `toggleGroup(row.group)` collapses it.

- **Sorting**: on a `sortable` row, call `grid.toggleSort(row.dataField)`; `row.sort` is `asc` or `desc`.
- **Selection**: pass `selection`, draw the rows of `kind: 'selection'` with your checkboxes (`column.selected`,
  `row.status`), then call `toggleSelection(key, checked)` and `selectAll(checked)`. Clicking a cell is already wired
  (controls excluded).
- **Editing**: pass `editing`; when `column.editing?.dataField === row.dataField`, render
  `<input {...grid.editorProps(row, column)} />` and `column.editing.error`. Then `grid.saveEdit()` or
  `grid.cancelEdit()`; also `grid.startEdit(key, field)` and `grid.getChanges()`.
- **Comparison**: pass `comparison`; `cellProps` sets `cell-reference` and `cell-different`, for you to style.
- **Column resizing**: `defaultDimensions: { allowResize: true }`, nothing else to write.
- **Keyboard**: nothing to do, it works as soon as the scrolling area is wired; style
  `[role='gridcell']:focus-visible`.

Options are those of the core, including `onGroupToggled`, plus `striped`. They are read at each render: building
items on the fly works but reads the keys (and sorts) again, so prefer a stable array (`useMemo`). Invalid data
throws a `GridError` during rendering (catch it with an error boundary).

## Exports

`useTransposedGrid`, types `UseTransposedGridOptions`, `ReactTransposedGrid`, `GridElementProps`, `Row`, `Group`,
`WindowRow`, `WindowColumn`.

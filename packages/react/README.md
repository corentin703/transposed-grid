# transposed-grid-react

Adaptateur React headless : tu écris le HTML et le CSS, le hook fournit la fenêtre visible, les rôles ARIA et la
géométrie nécessaire à la virtualisation. Lecture seule pour l'instant (J1).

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

La zone de défilement doit avoir une hauteur (CSS). Un en-tête de groupe a `kind: 'group'` ; `toggleGroup(row.group)`
le replie.

Redimensionnement : `defaultDimensions: { allowResize: true }`, rien d'autre à écrire.

Clavier : rien à faire, il est géré dès que la zone de défilement est branchée ; stylez
`[role='gridcell']:focus-visible`.

Édition : passer l'option `editing` ; quand `column.editing?.dataField === row.dataField`, rendre
`<input {...grid.editorProps(row, column)} />` et `column.editing.error`. Puis `grid.saveEdit()` ou
`grid.cancelEdit()` ; aussi `grid.startEdit(clé, champ)` et `grid.getChanges()`.

Sélection : passer l'option `selection`, dessiner la ligne `row.kind === 'selection'` avec vos cases
(`column.selected`, `row.status`), puis appeler `toggleSelection(key, coché)` et `selectAll(coché)`. Le clic sur une
cellule est déjà branché (contrôles exclus).

Comparaison : passer l'option `comparison` ; `cellProps` / `tgCell` posent les classes `cell-reference` et
`cell-different`, à styler.

Tri : sur une ligne `sortable`, appeler `grid.toggleSort(row.dataField)` ; `row.sort` vaut `asc` ou `desc`.

Options : celles du cœur, dont `onGroupToggled`, plus `striped`. Elles sont relues à chaque rendu ; construire les
items à la volée fonctionne mais refait la lecture des clés (et le tri), mieux vaut un tableau stable (`useMemo`). Des données
invalides lèvent une `GridError` pendant le rendu (à intercepter par une *error boundary*).

## Exports

`useTransposedGrid`, types `UseTransposedGridOptions`, `ReactTransposedGrid`, `GridElementProps`, `Row`, `Group`, `WindowRow`, `WindowColumn`.

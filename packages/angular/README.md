# @transposed-grid/angular

Adaptateur Angular headless : tu écris le HTML et le CSS, la bibliothèque fournit la fenêtre visible, les rôles ARIA
et la géométrie nécessaire à la virtualisation. Lecture seule pour l'instant (J1).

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

La zone de défilement doit avoir une hauteur (CSS). Vos classes et vos styles sont conservés. Options propres à
l'adaptateur : `striped` (une colonne sur deux porte `cell-striped`), `onGroupToggled`.

Redimensionnement : `defaultDimensions: { allowResize: true }`, rien d'autre à écrire.

Clavier : rien à faire, il est géré dès que la zone de défilement est branchée ; stylez
`[role='gridcell']:focus-visible`.

Édition : passer l'option `editing` ; quand `column.editing?.dataField === row.dataField`, placer
`<input tgEditor />` dans la cellule et afficher `column.editing.error`. Puis `grid.saveEdit()` ou
`grid.cancelEdit()` ; aussi `grid.startEdit(clé, champ)` et `grid.getChanges()`. Export `TgEditor`.

Sélection : passer l'option `selection`, dessiner la ligne `row.kind === 'selection'` avec vos cases
(`column.selected`, `row.status`), puis appeler `toggleSelection(key, coché)` et `selectAll(coché)`. Le clic sur une
cellule est déjà branché (contrôles exclus).

Comparaison : passer l'option `comparison` ; `cellProps` / `tgCell` posent les classes `cell-reference` et
`cell-different`, à styler.

Tri : sur une ligne `sortable`, appeler `grid.toggleSort(row.dataField)` ; `row.sort` vaut `asc` ou `desc`.

## Exports

`injectTransposedGrid`, `TransposedGridDirectives` (`TgViewport`, `TgCanvas`, `TgRow`, `TgHeader`, `TgCell`), types
`AngularTransposedGrid`, `GridHandle`, `InjectTransposedGridOptions`, `Row`, `Group`, `WindowRow`, `WindowColumn`.

Le paquet publiable est `dist/` ; `exports` désigne la source, comme l'attend `@angular/build:library`.

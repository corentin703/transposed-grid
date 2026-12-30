import type { EditingOptions } from 'transposed-grid-core';
import { useTransposedGrid } from 'transposed-grid-react';
import { useEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { getComparison, getSelection, shownItems, subscribeComparison } from '../shared/comparison';
import { currentDemo } from '../shared/demos';
import { editing, editingControls } from '../shared/editing';
import '../shared/grid.css';
import { announce, mountNavigation } from '../shared/navigation';
import '../shared/page.css';
import type { Pump } from '../shared/pumps';

const demo = currentDemo();
const pumps = demo.makeItems();

/** The adapter is headless: a cell holds whatever you render. */
function CellContent({ field, pump }: { field: string; pump: Pump }) {
  const value = pump[field];

  switch (field) {
    case 'photo':
      return <img className="photo" src={String(value)} alt={`Drawing of ${pump.name}`} />;
    case 'status':
      return <span className={`badge badge-${value}`}>{value}</span>;
    case 'load':
      return <meter max={100} value={Number(value)} aria-label={`Load ${value}%`} />;
    case 'datasheet':
      return (
        <button type="button" className="datasheet" onClick={() => announce(`Datasheet ${value} of ${pump.name}`)}>
          {value}
        </button>
      );
    default:
      return <>{String(value ?? '')}</>;
  }
}

function PumpComparison() {
  const comparison = useSyncExternalStore(subscribeComparison, getComparison);
  const items = useSyncExternalStore(subscribeComparison, () => shownItems(pumps));
  const selection = useSyncExternalStore(subscribeComparison, getSelection);
  const grid = useTransposedGrid<Pump>({
    rows: demo.rows,
    groups: demo.groups,
    fixedGroups: demo.fixedGroups,
    items,
    selection: demo.compares ? selection : undefined,
    editing: demo.edits ? (editing as EditingOptions<Pump>) : undefined,
    comparison: demo.compares ? comparison : undefined,
    primaryKey: 'ref',
    defaultDimensions: { allowResize: true },
  });
  const { saveEdit, cancelEdit } = grid;
  useEffect(() => {
    if (!demo.edits) return;
    const controls = editingControls({ save: () => void saveEdit(), cancel: cancelEdit });
    document.querySelector('h1')?.after(controls);
    return () => controls.remove();
  }, [saveEdit, cancelEdit]);
  const viewport = grid.viewportProps();

  return (
    <div {...viewport} className={`${viewport.className} pumps ${demo.theme ?? ''}`} aria-label="Pumps">
      <div {...grid.canvasProps()}>
        {grid.visibleRows.map((row) => (
          <div key={row.id} {...grid.rowProps(row)}>
            <div {...grid.headerProps(row)} onClick={row.sortable ? () => grid.toggleSort(row.dataField) : undefined}>
              {row.kind === 'selection' ? (
                <>
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={row.status === 'all'}
                    ref={(box) => void (box && (box.indeterminate = row.status === 'some'))}
                    onChange={(event) => grid.selectAll(event.target.checked)}
                  />
                  {row.caption}
                </>
              ) : row.kind === 'group' ? (
                <button type="button" aria-expanded={!row.collapsed} onClick={() => grid.toggleGroup(row.group)}>
                  {row.collapsed ? '▸' : '▾'} {row.caption}
                </button>
              ) : row.sortable ? (
                <button type="button">
                  {row.caption}
                  <span aria-hidden="true">{row.sort && (row.sort === 'asc' ? ' ▲' : ' ▼')}</span>
                </button>
              ) : (
                row.caption
              )}
            </div>
            {row.kind === 'field' &&
              grid.visibleColumns.map((column) => (
                <div key={column.key} {...grid.cellProps(row, column)}>
                  {column.editing?.dataField === row.dataField ? (
                    <>
                      <input {...grid.editorProps(row, column)} />
                      {column.editing.error && (
                        <span className="cell_error" role="alert">
                          {column.editing.error}
                        </span>
                      )}
                    </>
                  ) : (
                    <CellContent field={row.dataField} pump={column.item} />
                  )}
                </div>
              ))}
            {row.kind === 'selection' &&
              grid.visibleColumns.map((column) => (
                <div key={column.key} {...grid.cellProps(row, column)}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${column.key}`}
                    checked={column.selected}
                    onChange={(event) => grid.toggleSelection(column.key, event.target.checked)}
                  />
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

mountNavigation();
createRoot(document.getElementById('root') as HTMLElement).render(<PumpComparison />);

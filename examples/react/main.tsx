import { useTransposedGrid } from '@transposed-grid/react';
import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { getComparison, subscribeComparison } from '../shared/comparison';
import { currentDemo } from '../shared/demos';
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
      return <>{value}</>;
  }
}

function PumpComparison() {
  const comparison = useSyncExternalStore(subscribeComparison, getComparison);
  const grid = useTransposedGrid<Pump>({
    rows: demo.rows,
    groups: demo.groups,
    fixedGroups: demo.fixedGroups,
    items: pumps,
    comparison: demo.compares ? comparison : undefined,
    primaryKey: 'ref',
  });
  const viewport = grid.viewportProps();

  return (
    <div {...viewport} className={`${viewport.className} pumps ${demo.theme ?? ''}`} aria-label="Pumps">
      <div {...grid.canvasProps()}>
        {grid.visibleRows.map((row) => (
          <div key={row.id} {...grid.rowProps(row)}>
            <div {...grid.headerProps(row)} onClick={row.sortable ? () => grid.toggleSort(row.dataField) : undefined}>
              {row.kind === 'group' ? (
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
                  <CellContent field={row.dataField} pump={column.item} />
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

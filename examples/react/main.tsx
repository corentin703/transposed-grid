import { useTransposedGrid } from '@transposed-grid/react';
import { createRoot } from 'react-dom/client';
import '../shared/grid.css';
import '../shared/page.css';
import { groups, makePumps, rows, type Pump } from '../shared/pumps';

const pumps = makePumps();

function PumpComparison() {
  const grid = useTransposedGrid<Pump>({ rows, groups, items: pumps, primaryKey: 'ref' });
  const viewport = grid.viewportProps();

  return (
    <div {...viewport} className={`${viewport.className} pumps`} aria-label="Pumps">
      <div {...grid.canvasProps()}>
        {grid.visibleRows.map((row) => (
          <div key={row.id} {...grid.rowProps(row)}>
            <div {...grid.headerProps(row)}>
              {row.kind === 'group' ? (
                <button type="button" aria-expanded={!row.collapsed} onClick={() => grid.toggleGroup(row.group)}>
                  {row.collapsed ? '▸' : '▾'} {row.caption}
                </button>
              ) : (
                row.caption
              )}
            </div>
            {row.kind === 'field' &&
              grid.visibleColumns.map((column) => (
                <div key={column.key} {...grid.cellProps(row, column)}>
                  {column.item[row.dataField]}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(<PumpComparison />);

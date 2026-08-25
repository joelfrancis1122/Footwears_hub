import './DataTable.css';
import { ChevronUp, ChevronDown } from 'lucide-react';

export default function DataTable({
  columns,
  data,
  sortBy,
  sortOrder,
  onSort,
  onRowClick,
  rowClassName,
  emptyMessage = 'No data found',
  className = '',
}) {
  return (
    <div className={`data-table-wrapper ${className}`}>
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`data-table__th ${col.sortable ? 'data-table__th--sortable' : ''} ${col.align ? `data-table__th--${col.align}` : ''}`}
                onClick={() => col.sortable && onSort && onSort(col.key)}
                style={{ width: col.width }}
              >
                <div className="data-table__th-inner">
                  <span>{col.label}</span>
                  {col.sortable && sortBy === col.key && (
                    sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="data-table__empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr
                key={row._id || row.id || i}
                className={`data-table__row ${onRowClick ? 'data-table__row--clickable' : ''} ${rowClassName ? rowClassName(row) : ''}`}
                onClick={() => onRowClick && onRowClick(row)}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    data-label={col.label}
                    className={`data-table__td ${col.align ? `data-table__td--${col.align}` : ''}`}
                  >
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

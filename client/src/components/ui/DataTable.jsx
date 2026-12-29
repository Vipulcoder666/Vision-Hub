const NO_VALUE = '–'

function getCellContent(column, row) {
  const content = column.render ? column.render(row) : (row[column.key] ?? NO_VALUE)
  if (!column.truncate) return content

  return (
    <span className="block max-w-56 truncate" title={row[column.key]}>
      {content}
    </span>
  )
}

/** Columns: `{ key, header, render?, align?, truncate? }`. The first column labels each row. */
export default function DataTable({ caption, columns, rows, emptyState }) {
  if (rows.length === 0) return emptyState

  const getCellClasses = ({ align }) =>
    `px-5 py-3 whitespace-nowrap ${align === 'right' ? 'text-right tabular-nums' : 'text-left'}`

  return (
    // Focusable for keyboard scrolling. Positioned so screen-reader-only text inside stays clipped.
    <div role="region" aria-label={caption} tabIndex={0} className="relative overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-muted">
            {columns.map((column) => (
              <th key={column.key} scope="col" className={`font-normal ${getCellClasses(column)}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column, index) => {
                const content = getCellContent(column, row)
                return index === 0 ? (
                  <th key={column.key} scope="row" className={`font-medium ${getCellClasses(column)}`}>
                    {content}
                  </th>
                ) : (
                  <td key={column.key} className={getCellClasses(column)}>
                    {content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

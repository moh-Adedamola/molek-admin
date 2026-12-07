/*
 * Shared admin table. Columns can set hideOnMobile: true to drop less
 * important columns on phones; the table scrolls sideways (keyboard too)
 * when it is still wider than the screen.
 */
export function Table({ columns, data, loading = false, onRowClick, label = "Table" }) {
  if (loading) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton h-16" />
        ))}
      </div>
    )
  }
  const hidden = (col) => col.hideBelow === "xl" ? "hidden xl:table-cell" : col.hideBelow === "lg" ? "hidden lg:table-cell" : col.hideOnMobile ? "hidden md:table-cell" : ""
  const cell = (col) => `px-3 py-3 lg:px-4 ${hidden(col)}`
  const titleCol = columns.find((c) => c.cardTitle)
  const actionsCol = columns.find((c) => c.cardActions)
  const selectCol = columns.find((c) => c.key === "_select")
  const cardCols = columns.filter((c) => c !== titleCol && c !== actionsCol && c !== selectCol && !c.hideOnMobile && !c.hideBelow)
  const value = (col, row) => (col.render ? col.render(row[col.key], row) : row[col.key])
  return (
    <div>
      {/* Phones: one card per row, so nothing important is off-screen. */}
      {titleCol && (
        <ul className="md:hidden space-y-3" aria-label={label}>
          {data.map((row, idx) => (
            <li key={row.id ?? idx} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-start gap-3">
                {selectCol && <div className="pt-1">{value(selectCol, row)}</div>}
                <div className="min-w-0 flex-1">{value(titleCol, row)}</div>
              </div>
              {cardCols.length > 0 && (
                <dl className="mt-3 grid grid-cols-1 min-[400px]:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {cardCols.map((col) => (
                    <div key={col.key}>
                      <dt className="text-gray-600">{typeof col.label === "string" ? col.label : ""}</dt>
                      <dd className="text-gray-900 break-words min-w-0">{value(col, row)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {actionsCol && <div className="mt-3 border-t border-gray-100 pt-3">{value(actionsCol, row)}</div>}
            </li>
          ))}
        </ul>
      )}
      <div className={titleCol ? "hidden md:block" : ""}>
      {!titleCol && data.length > 0 && <p className="md:hidden mb-1 text-sm text-gray-600">Swipe the table sideways to see more.</p>}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white" role="region" aria-label={label} tabIndex={0}>
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {columns.map((col) => (
                <th key={col.key} scope="col" className={`${cell(col)} text-left text-sm font-semibold text-gray-700`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr
                key={row.id ?? idx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-gray-100 last:border-0 hover:bg-gray-50 ${onRowClick ? "cursor-pointer" : ""}`}
              >
                {columns.map((col) => (
                  <td key={col.key} className={`${cell(col)} align-middle text-gray-900`}>
                    {value(col, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  )
}

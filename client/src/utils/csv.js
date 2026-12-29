function escapeCell(value) {
  const text = String(value ?? '')
  // Spreadsheets run cells that start with these characters as formulas.
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safeText) ? `"${safeText.replaceAll('"', '""')}"` : safeText
}

/** Columns: `{ header, getValue(row) }`. */
export function toCsv(columns, rows) {
  const lines = [
    columns.map((column) => column.header),
    ...rows.map((row) => columns.map((column) => column.getValue(row))),
  ]
  return lines.map((cells) => cells.map(escapeCell).join(',')).join('\r\n')
}

export function downloadCsv(fileName, csv) {
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

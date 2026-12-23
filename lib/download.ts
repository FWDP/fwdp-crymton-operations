export async function workbook(
  name: string,
  sheets: { sheet: string; rows: object[] }[],
) {
  const { default: write } = await import('write-excel-file/browser')
  await write(
    sheets.map(({ sheet, rows }) => {
      const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))]
      const data = rows.map((row) =>
        headers.map((key) => {
          const value: unknown = (row as Record<string, unknown>)[key]
          return typeof value === 'number' || typeof value === 'boolean'
            ? value
            : String(value ?? '')
        }),
      )
      return { sheet, data: [headers, ...data] }
    }),
  ).toFile(name + '.xlsx')
}
export function csv(name: string, rows: object[]) {
  const keys = Object.keys(rows[0] ?? {})
  const quote = (value: unknown) => {
    const text = String(value ?? '')
    const safe =
      typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+@-])/.test(text)
        ? "'" + text
        : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const lines = [
    keys.map(quote).join(','),
    ...rows.map((row) => Object.values(row).map(quote).join(',')),
  ]
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

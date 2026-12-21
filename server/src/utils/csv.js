// CSV helpers. Cells that start with = + - @ (or tab/CR) are prefixed with an apostrophe
// to stop spreadsheet formula injection when the export is opened in Excel/Sheets.
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  let s = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r;]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const r of rows) lines.push(r.map(csvCell).join(','));
  // BOM so Excel opens UTF-8 (accents) correctly.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

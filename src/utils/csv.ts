/**
 * Pure CSV serialization helpers with spreadsheet formula-injection protection.
 * Neutralizes cells beginning with =, +, -, @, tab, or CR (even after leading spaces)
 * so exported CRM CSV files cannot execute formulas in Excel, LibreOffice, or Google Sheets.
 */
const FORMULA_TRIGGER_PATTERN = /^[\s]*[=+\-@\t\r]/;

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_TRIGGER_PATTERN.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows]
    .map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(','))
    .join('\n');
}

/** Characters that make spreadsheet programs run a cell as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

function toCell(value: string) {
  // Crew type these texts, so a leading quote keeps them from being executed.
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: string[][]): string {
  return rows.map((row) => `${row.map(toCell).join(",")}\r\n`).join("");
}

export function csvResponse(rows: string[][], fileName: string): Response {
  // The byte order mark makes Excel read accents and symbols correctly.
  return new Response(`\uFEFF${toCsv(rows)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

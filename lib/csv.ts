// Generic CSV serializer for A6's "export of every table" (B5 item 3) — the
// column set is whatever the caller's rows actually have, not hard-coded
// per table, so a later schema change needs no change here.
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const columns = Array.from(rows.reduce((set, row) => {
    Object.keys(row).forEach((k) => set.add(k));
    return set;
  }, new Set<string>()));
  const header = columns.map(csvCell).join(",");
  const lines = rows.map((row) => columns.map((c) => csvCell(row[c])).join(","));
  return [header, ...lines].join("\n");
}

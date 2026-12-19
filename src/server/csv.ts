/** Escapes what ILIKE treats as wildcards. */
export const contains = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

/** Minimal CSV reader: quotes, and the separators Excel uses (comma, semicolon, tab). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const head = src.split(/\r?\n/, 1)[0];
  const sep = [",", ";", "\t"].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    rows.push([...row, cell]);
    row = [];
    cell = "";
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') cell += src[++i];
      else quoted = false;
    } else if (ch === '"' && !cell) {
      quoted = true;
    } else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      endRow();
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell || row.length) endRow();
  return rows;
}

/** `exact` marks a key that is read back by an import, so nothing may be put in front of it. */
export type Cell = string | number | { exact: string };

/** A sheet Excel opens correctly: UTF-8 mark, quoted text, and no text that could run as a formula. */
export function toCsv(head: string[], rows: Cell[][]): string {
  const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const cell = (v: Cell) => {
    if (typeof v === "number") return String(v);
    if (typeof v === "object") return quote(v.exact);
    if (!v) return "";
    return quote(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  };
  return `\uFEFF${[head.join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n")}\r\n`;
}

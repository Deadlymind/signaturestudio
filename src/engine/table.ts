// Tables as people have them: from Excel, from a directory export, pasted from a spreadsheet.

/** The letters of a file, whatever encoding it was saved in. */
export function decodeBytes(bytes: Uint8Array): string {
  const has = (...marks: number[]) => marks.every((mark, i) => bytes[i] === mark);
  if (has(0xff, 0xfe)) return new TextDecoder("utf-16le").decode(bytes);
  if (has(0xfe, 0xff)) return new TextDecoder("utf-16be").decode(bytes);
  // UTF-16 without a mark: every second byte of plain letters is empty.
  const start = bytes.subarray(0, 200);
  const empty = start.filter((byte, i) => i % 2 === 1 && byte === 0).length;
  if (start.length > 8 && empty > start.length / 3) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older versions of Excel save the alphabet of the computer.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function split(text: string, comma: string, most = Number.POSITIVE_INFINITY): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length && rows.length < most; i += 1) {
    const letter = text[i];
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (letter === '"' && !cell.trim()) {
      quoted = true;
      cell = "";
    } else if (letter === comma) endCell();
    else if (letter === "\n" || letter === "\r") {
      if (letter === "\r" && text[i + 1] === "\n") i += 1;
      endRow();
    } else cell += letter;
  }
  if (cell || row.length) endRow();
  return rows;
}

/** Rows of cells. Commas, semicolons and tabs all occur; the one that makes even rows is it. */
export function parseTable(source: string): string[][] {
  let text = source.replace(/^\uFEFF/, "");
  const told = /^sep=(.)\r?\n/i.exec(text);
  if (told) text = text.slice(told[0].length);
  const rate = (comma: string): number => {
    const counts = split(text, comma, 20).map((row) => row.length);
    const wide = counts.filter((count) => count > 1);
    const usual = wide.sort((a, b) => wide.filter((n) => n === b).length - wide.filter((n) => n === a).length)[0] ?? 1;
    return usual > 1 ? counts.filter((count) => count === usual).length / counts.length + usual / 1000 : 0;
  };
  const comma = told?.[1] ?? ["\t", ";", ",", "|"].map((one) => ({ one, value: rate(one) })).reduce((best, next) => (next.value > best.value ? next : best)).one;
  const rows = split(text, comma);
  const width = Math.max(0, ...rows.map((row) => row.length));
  return rows.map((row) => [...row, ...Array<string>(width - row.length).fill("")]);
}

/** One line of a CSV file. */
export const csvLine = (cells: readonly string[], comma = ","): string => cells.map((cell) => (/[",;\n\r\t]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(comma);

/** The sign between cells that Excel expects in a language: where the comma stands in numbers, it is the semicolon. */
export const commaOf = (language: string): "," | ";" => (new Intl.NumberFormat(language).format(1.5).includes(",") ? ";" : ",");

/** Rows as a file that Excel opens with a double click, accents included. */
export const csvFile = (rows: readonly (readonly string[])[], comma: string): string => `\uFEFF${rows.map((row) => `${csvLine(row, comma)}\r\n`).join("")}`;

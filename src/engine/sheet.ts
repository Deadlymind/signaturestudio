// A list of people as a file: CSV in any encoding, or the first sheet of an Excel file (.xlsx), which is
// a ZIP with XML in it. The browser can unpack that by itself.
import { tokens } from "./html";
import { decodeBytes, parseTable } from "./table";

const u16 = (bytes: Uint8Array, at: number): number => bytes[at] + bytes[at + 1] * 256;
const u32 = (bytes: Uint8Array, at: number): number => u16(bytes, at) + u16(bytes, at + 2) * 65536;

/** No list of people needs more than this. A small file can hide an endless one. */
const MOST_BYTES = 60_000_000;

async function inflate(packed: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > MOST_BYTES) throw new Error("too large");
    pieces.push(next.value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length;
  }
  return all;
}

/** Opens a ZIP and gives back a way to read the text files in it. */
function openZip(bytes: Uint8Array<ArrayBuffer>): (name: string) => Promise<string | null> {
  // The list of files is found from the end.
  let end = bytes.length - 22;
  while (end >= 0 && u32(bytes, end) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error("no list of files");
  const places = new Map<string, { at: number; size: number; packed: boolean }>();
  let at = u32(bytes, end + 16);
  for (let left = u16(bytes, end + 10); left > 0 && u32(bytes, at) === 0x02014b50; left -= 1) {
    const [nameSize, extraSize, noteSize] = [u16(bytes, at + 28), u16(bytes, at + 30), u16(bytes, at + 32)];
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameSize));
    places.set(name.replace(/^\//, ""), { at: u32(bytes, at + 42), size: u32(bytes, at + 20), packed: u16(bytes, at + 10) !== 0 });
    at += 46 + nameSize + extraSize + noteSize;
  }
  return async (name) => {
    const place = places.get(name);
    if (!place) return null;
    const start = place.at + 30 + u16(bytes, place.at + 26) + u16(bytes, place.at + 28);
    const data = bytes.slice(start, start + place.size);
    return new TextDecoder().decode(place.packed ? await inflate(data) : data);
  };
}

interface Element {
  tag: string;
  attrs: Record<string, string>;
}
/** Walks through XML. Names lose their prefix, because not every program writes them alike. */
function walk(xml: string, on: { open?: (element: Element) => void; close?: (tag: string) => void; text?: (text: string) => void }): void {
  const bare = (tag: string) => tag.replace(/^.*:/, "");
  for (const token of tokens(xml)) {
    if (token.kind === "text") on.text?.(token.text);
    else if (token.kind === "close") on.close?.(bare(token.tag));
    else {
      on.open?.({ tag: bare(token.tag), attrs: token.attrs });
      if (token.closed) on.close?.(bare(token.tag));
    }
  }
}
/** Excel writes some signs as _x000D_. */
const plain = (text: string): string => text.replace(/_x([0-9a-f]{4})_/gi, (_, code: string) => String.fromCharCode(Number.parseInt(code, 16))).replace(/\r\n?/g, "\n");

function sharedTexts(xml: string): string[] {
  const list: string[] = [];
  let text = "";
  let inside = false;
  // A reading aid above Japanese signs is no part of the word.
  let aid = false;
  walk(xml, {
    open: ({ tag }) => {
      if (tag === "si") text = "";
      if (tag === "rph") aid = true;
      if (tag === "t") inside = true;
    },
    close: (tag) => {
      if (tag === "si") list.push(plain(text));
      if (tag === "rph") aid = false;
      if (tag === "t") inside = false;
    },
    text: (more) => {
      if (inside && !aid) text += more;
    },
  });
  return list;
}

/** "AB12" is in the column 27, counted from 0. */
const columnOf = (place: string): number => [.../^[A-Z]*/i.exec(place)?.[0].toUpperCase() ?? ""].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

function cellsOf(xml: string, shared: readonly string[]): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let column = -1;
  let kind = "";
  let text = "";
  let reading = false;
  walk(xml, {
    open: ({ tag, attrs }) => {
      if (tag === "row") {
        row = [];
        column = -1;
      } else if (tag === "c") {
        column = attrs.r ? columnOf(attrs.r) : column + 1;
        kind = attrs.t ?? "n";
        text = "";
      } else if (tag === "v" || tag === "t") reading = true;
      else if (tag === "rph") reading = false;
    },
    text: (more) => {
      if (reading) text += more;
    },
    close: (tag) => {
      if (tag === "v" || tag === "t") reading = false;
      else if (tag === "c" && column >= 0 && column < 200) {
        // A long phone number may stand there as 4.42079460118E+11.
        const value = kind === "s" ? shared[Number(text)] ?? "" : kind === "e" ? "" : kind === "n" && /e/i.test(text) ? String(Number(text)) : plain(text);
        while (row.length < column) row.push("");
        row[column] = value.trim();
      } else if (tag === "row" && row.some(Boolean)) rows.push(row);
    },
  });
  const width = Math.max(0, ...rows.map((one) => one.length));
  return rows.map((one) => [...one, ...Array<string>(width - one.length).fill("")]);
}

async function firstSheet(bytes: Uint8Array<ArrayBuffer>): Promise<string[][] | null> {
  const read = openZip(bytes);
  const book = await read("xl/workbook.xml");
  if (book === null) return null;
  let wanted = "";
  walk(book, {
    open: ({ tag, attrs }) => {
      if (tag === "sheet" && !wanted && !/hidden/i.test(attrs.state ?? "")) wanted = Object.entries(attrs).find(([name]) => /(^|:)id$/.test(name))?.[1] ?? "";
    },
  });
  let target = "";
  walk((await read("xl/_rels/workbook.xml.rels")) ?? "", {
    open: ({ tag, attrs }) => {
      if (tag === "relationship" && attrs.id === wanted) target = attrs.target ?? "";
    },
  });
  const sheet = await read(target.startsWith("/") ? target.slice(1) : `xl/${target || "worksheets/sheet1.xml"}`);
  if (sheet === null) return null;
  return cellsOf(sheet, sharedTexts((await read("xl/sharedStrings.xml")) ?? ""));
}

/** Why a file could not be read: Excel's format from before 2007, or no table at all. */
export type SheetFault = "old" | "other";

export async function readTable(bytes: Uint8Array<ArrayBuffer>): Promise<string[][] | SheetFault> {
  if (u32(bytes, 0) === 0xe011cfd0) return "old";
  if (u32(bytes, 0) === 0x04034b50) {
    try {
      return (await firstSheet(bytes)) ?? "other";
    } catch {
      return "other";
    }
  }
  const text = decodeBytes(bytes);
  // Pictures and PDF files are full of signs that no list has.
  if (/[\u0000-\u0008\u000e-\u001f]/.test(text.slice(0, 4000))) return "other";
  return parseTable(text);
}

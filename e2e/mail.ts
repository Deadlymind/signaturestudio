// What the tests of this app need: a stand-in for a mail program, a website with pictures, and a look into files.
import { readFileSync } from "node:fs";
import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";
import type { BrowserContext, Download, Locator, Page } from "@playwright/test";
import { png } from "./samples";

/** A round face on blue, twice as large as it is shown, and a wide logo. */
const face = png(192, 192, (x, y) => ((x - 96) ** 2 + (y - 84) ** 2 < 52 ** 2 ? [246, 205, 170, 255] : [44, 92, 160, 255])).buffer;
const logo = png(240, 80, (x, y) => (x < 10 || x > 229 || y < 10 || y > 69 ? [140, 40, 40, 255] : [250, 246, 238, 255])).buffer;

/** Pictures on the person's own website, which does not exist. Returns the addresses that were asked for. */
export async function website(context: BrowserContext): Promise<string[]> {
  const asked: string[] = [];
  await context.route("https://tidewater.example/**", (route) => {
    const { pathname } = new URL(route.request().url());
    asked.push(pathname);
    return pathname === "/gone.png" ? route.fulfill({ status: 404 }) : route.fulfill({ contentType: "image/png", body: pathname.includes("logo") ? logo : face });
  });
  return asked;
}

const SHEET = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Mail</title><body style="margin:24px;background:#fff"><div contenteditable="true" role="textbox" aria-label="Signature" style="width:564px;min-height:60px;outline:none"></div><script>
document.querySelector("div").addEventListener("paste", (event) => { window.arrived = { html: event.clipboardData.getData("text/html"), plain: event.clipboardData.getData("text/plain") }; });
</script></body></html>`;

export interface Arrived {
  /** The clipboard, letter by letter. */
  html: string;
  plain: string;
  /** The page it was pasted into, as into the settings of a mail program that runs in a browser. */
  mail: Page;
  /** What the browser made of it there. */
  field: Locator;
}

/** Pastes what lies on the clipboard of the test browser. */
export async function pasteIntoMail(context: BrowserContext): Promise<Arrived> {
  const mail = await context.newPage();
  await mail.route("https://mail.example/**", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: SHEET }));
  await mail.goto("https://mail.example/");
  const field = mail.getByRole("textbox", { name: "Signature" });
  await field.click();
  await mail.keyboard.press("ControlOrMeta+v");
  const arrived = await mail.evaluate(() => (window as unknown as { arrived?: { html: string; plain: string } }).arrived ?? { html: "", plain: "" });
  // Chrome puts a line about the encoding in front on some systems.
  return { html: arrived.html.replace(/^<meta[^>]*>/, ""), plain: arrived.plain, mail, field };
}

export interface Placed {
  what: string;
  box: number[];
}
/** Every word and picture of a signature and where it stands, counted from its own corner. */
export const placesIn = (signature: Locator): Promise<Placed[]> =>
  signature.evaluate((root) => {
    const table = root.matches("table") ? root : root.querySelector("table");
    if (!table) return [];
    const corner = table.getBoundingClientRect();
    const boxOf = (one: DOMRect) => [one.left - corner.left, one.top - corner.top, one.width, one.height].map((n) => Math.round(n * 10) / 10);
    const found: { what: string; box: number[] }[] = [{ what: "all", box: boxOf(corner) }];
    const walk = document.createTreeWalker(table, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (node instanceof HTMLImageElement) found.push({ what: `picture: ${node.alt}`, box: boxOf(node.getBoundingClientRect()) });
      else if (node.nodeType === 3 && (node.nodeValue ?? "").trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        found.push({ what: (node.nodeValue ?? "").replace(/\s+/g, " ").trim(), box: boxOf(range.getBoundingClientRect()) });
      }
    }
    return found;
  });

export const bytesOf = async (download: Download): Promise<Buffer> => readFileSync(await download.path());
export const saved = async (page: Page, act: () => Promise<unknown>): Promise<{ name: string; bytes: Buffer }> => {
  const [download] = await Promise.all([page.waitForEvent("download"), act()]);
  return { name: download.suggestedFilename(), bytes: await bytesOf(download) };
};

/** The files of a ZIP, by the list at its end. Checksums and sizes are looked at as well. */
export function unzip(zip: Buffer): Map<string, Buffer> {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error("no ZIP file");
  const files = new Map<string, Buffer>();
  for (let n = zip.readUInt16LE(end + 10), at = zip.readUInt32LE(end + 16); n > 0; n -= 1) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error("the list of the ZIP is damaged");
    const [method, crc, packed, size] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 16), zip.readUInt32LE(at + 20), zip.readUInt32LE(at + 24)];
    const [nameSize, extra, comment, local] = [zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)];
    const name = zip.subarray(at + 46, at + 46 + nameSize).toString("utf8");
    const from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(from, from + packed);
    const file = method ? inflateRawSync(data) : Buffer.from(data);
    if (file.length !== size || crc32(file) !== crc) throw new Error(`${name} is damaged`);
    files.set(name, file);
    at += 46 + nameSize + extra + comment;
  }
  return files;
}

/** A small workbook, compressed the way Excel does it. */
export function xlsx(rows: readonly (readonly (string | number)[])[]): Buffer {
  const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const strings = [...new Set(rows.flat().filter((one): one is string => typeof one === "string"))];
  const cell = (value: string | number, r: number, c: number) => {
    const place = `${String.fromCharCode(65 + c)}${r + 1}`;
    return typeof value === "number" ? `<c r="${place}"><v>${value}</v></c>` : `<c r="${place}" t="s"><v>${strings.indexOf(value)}</v></c>`;
  };
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const linked = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files: Record<string, string> = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${main}" xmlns:r="${linked}"><sheets><sheet name="People" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${linked}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/sharedStrings.xml": `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="${main}">${strings.map((one) => `<si><t>${xml(one)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${main}"><sheetData>${rows.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => (value === "" ? "" : cell(value, r, c))).join("")}</row>`).join("")}</sheetData></worksheet>`,
  };
  const [parts, list]: [Buffer[], Buffer[]] = [[], []];
  let at = 0;
  for (const [path, content] of Object.entries(files)) {
    const [name, plain] = [Buffer.from(path), Buffer.from(content)];
    const packed = deflateRawSync(plain);
    const facts = Buffer.alloc(26);
    facts.writeUInt16LE(20, 0);
    facts.writeUInt16LE(8, 4);
    facts.writeUInt16LE(0x5b21, 8);
    facts.writeUInt32LE(crc32(plain), 10);
    facts.writeUInt32LE(packed.length, 14);
    facts.writeUInt32LE(plain.length, 18);
    facts.writeUInt16LE(name.length, 22);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), facts, name, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    list.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), facts, tail, name);
    at += 30 + name.length + packed.length;
  }
  const names = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(names.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, names, end]);
}

/** The parts of a letter file, by their type, unpacked. */
export function letterParts(letter: string): { head: string; parts: { head: string; bytes: Buffer }[] } {
  const [head] = letter.split("\r\n\r\n", 1);
  const borders = [...letter.matchAll(/boundary="([^"]+)"/g)].map((one) => one[1]);
  const pieces = borders.reduce((all, border) => all.flatMap((piece) => piece.split(`--${border}`)), [letter.slice(head.length)]);
  const parts = pieces
    .map((piece) => piece.replace(/^\r\n/, ""))
    .filter((piece) => /^Content-Type: (?!multipart)/.test(piece))
    .map((piece) => {
      const at = piece.indexOf("\r\n\r\n");
      return { head: piece.slice(0, at), bytes: Buffer.from(piece.slice(at + 4), "base64") };
    });
  return { head, parts };
}

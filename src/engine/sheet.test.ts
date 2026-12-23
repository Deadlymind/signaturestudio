import { describe, expect, it } from "vitest";
import { readTable } from "./sheet";
import { makeZip, type ZipFile } from "./zip";

const bytes = (text: string) => new TextEncoder().encode(text) as Uint8Array<ArrayBuffer>;
const book = '<?xml version="1.0"?><workbook xmlns:r="x"><sheets><sheet name="Old" sheetId="1" state="hidden" r:id="rId1"/><sheet name="People" sheetId="2" r:id="rId7"/></sheets></workbook>';
const rels = '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId7" Target="/xl/worksheets/people.xml"/></Relationships>';
const shared = '<sst><si><t>Name</t></si><si><t xml:space="preserve">Zoë &amp; </t></si><si><r><rPr><b/></rPr><t>佐藤</t></r><r><t>健</t></r><rPh sb="0" eb="2"><t>サトウ</t></rPh></si></sst>';
const sheet =
  '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Phone</t></is></c></row>' +
  '<row r="2"><c r="A2" t="s"><v>1</v></c><c r="C2"><v>4.42079460118E+11</v></c></row><row r="3"/>' +
  '<row r="4"><c r="A4" t="s"><v>2</v></c><c r="B4" t="str"><f>A1&amp;"x"</f><v>one_x000D_&#10;two</v></c><c r="C4" t="e"><v>#N/A</v></c></row></sheetData></worksheet>';
const files: ZipFile[] = [
  { name: "xl/workbook.xml", data: book },
  { name: "xl/_rels/workbook.xml.rels", data: rels },
  { name: "xl/sharedStrings.xml", data: shared },
  { name: "xl/worksheets/people.xml", data: sheet },
];
const rows = [["Name", "", "Phone"], ["Zoë &", "", "442079460118"], ["佐藤健", "one\ntwo", ""]];

describe("an Excel file", () => {
  it("gives the first sheet one can see", async () => expect(await readTable(makeZip(files))).toEqual(rows));

  it("may be packed, as Excel does it", async () => {
    // A ZIP with one packed file in it, put together by hand from the parts of the plain one.
    const packed = await Promise.all(
      files.map(async ({ name, data }) => ({ name, data: new Uint8Array(await new Response(new Blob([data as string]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()) })),
    );
    const zip = makeZip(packed);
    // Method 8 in both places where a ZIP names it.
    for (let at = 0; at < zip.length - 4; at += 1) {
      if (zip[at] !== 0x50 || zip[at + 1] !== 0x4b) continue;
      if (zip[at + 2] === 3 && zip[at + 3] === 4) zip[at + 8] = 8;
      if (zip[at + 2] === 1 && zip[at + 3] === 2) zip[at + 10] = 8;
    }
    expect(await readTable(zip)).toEqual(rows);
  });
});

it("reads text and says what it cannot read", async () => {
  expect(await readTable(bytes("Name;Title\nWren;Pilot"))).toEqual([["Name", "Title"], ["Wren", "Pilot"]]);
  expect(await readTable(Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1]))).toBe("old");
  expect(await readTable(bytes("PK\u0003\u0004 nothing in here"))).toBe("other");
  expect(await readTable(makeZip([{ name: "word/document.xml", data: "<w/>" }]))).toBe("other");
  expect(await readTable(bytes("%PDF-1.7\n\u0001\u0002"))).toBe("other");
  expect(await readTable(new Uint8Array())).toEqual([]);
});

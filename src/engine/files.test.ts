import { describe, expect, it } from "vitest";
import { contentId, copyPage, headerWords, outlookFiles, outlookPicture, reminder, testLetter } from "./letters";
import { crc32, makeZip } from "./zip";

const text = new TextDecoder();
const utf8 = (base64: string) => text.decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));

/** Reads a ZIP the way an unpacker does: from the list at its end. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  let at = view.getUint32(end + 16, true);
  expect(at + view.getUint32(end + 12, true)).toBe(end);
  const files: Record<string, string> = {};
  for (let n = view.getUint16(end + 10, true); n > 0; n -= 1) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const [sum, size, long, place] = [view.getUint32(at + 16, true), view.getUint32(at + 24, true), view.getUint16(at + 28, true), view.getUint32(at + 42, true)];
    const name = text.decode(bytes.subarray(at + 46, at + 46 + long));
    expect(view.getUint32(place, true)).toBe(0x04034b50);
    expect(view.getUint16(place + 6, true)).toBe(0x0800);
    const start = place + 30 + view.getUint16(place + 26, true);
    expect(text.decode(bytes.subarray(place + 30, start))).toBe(name);
    const data = bytes.subarray(start, start + size);
    expect(crc32(data)).toBe(sum);
    files[name] = text.decode(data);
    at += 46 + long;
  }
  return files;
}

describe("ZIP", () => {
  it("knows the usual checksum", () => expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926));
  it("holds what was put in", () => {
    const files = { "Zoë Ångström.html": "<p>größer</p>", "folder/Bo.txt": "", "a.bin": "x".repeat(70_000) };
    expect(unzip(makeZip(Object.entries(files).map(([name, data]) => ({ name, data })), new Date(2026, 11, 22, 9, 41, 30)))).toEqual(files);
  });
  it("can be empty", () => expect(unzip(makeZip([]))).toEqual({}));
});

describe("test letter", () => {
  const date = new Date("2026-12-22T09:41:00Z");
  const letter = (more: Partial<Parameters<typeof testLetter>[0]> = {}) => testLetter({ to: "wren@pigeon.example", subject: "A test", html: "<p>größe</p>", plain: "größe", date, ...more });

  it("is a letter with words and HTML", () => {
    const eml = letter();
    expect(eml).toMatch(/^X-Unsent: 1\r\nTo: wren@pigeon\.example\r\nSubject: A test\r\nDate: Tue, 22 Dec 2026 09:41:00 \+0000\r\n/);
    const bodies = [...eml.matchAll(/Content-Type: (text\/\w+)[^\r]*\r\nContent-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n\r?\n?--/g)].map(([, type, body]) => [type, utf8(body.replace(/\s/g, ""))]);
    expect(bodies).toEqual([["text/plain", "größe"], ["text/html", "<p>größe</p>"]]);
    expect(eml.split("\r\n").every((line) => line.length <= 78)).toBe(true);
  });
  it("lets nobody write into its head", () => {
    expect(letter({ to: "wren@pigeon.example\r\nBcc: all@pigeon.example" })).not.toMatch(/Bcc/);
    expect(letter({ to: "nobody" })).not.toMatch(/^To:/m);
    expect(letter({ subject: "Hi\r\nBcc: all@pigeon.example" })).not.toMatch(/^Bcc/m);
  });
  it("carries the pictures of this device inside", () => {
    const eml = letter({ pictures: [{ kind: "photo", data: "data:image/jpeg;base64,/9j/" }], html: `<img src="cid:${contentId("photo")}">` });
    expect(eml).toContain("Content-Type: multipart/related;");
    expect(eml).toContain('Content-ID: <photo@signature>\r\nContent-Disposition: inline; filename="photo.jpg"\r\n\r\n/9j/');
  });
  it("splits long and foreign subjects between letters, never inside one", () => {
    const subject = "Подпись для писем 😀 ".repeat(5).trim();
    const lines = headerWords(subject).split("\r\n ");
    expect(lines.every((line) => line.length <= 75)).toBe(true);
    expect(lines.map((line) => utf8(line.slice(10, -2))).join("")).toBe(subject);
  });
});

it("fills the folder of classic Outlook", () => {
  const photo = { kind: "photo" as const, data: "data:image/png;base64,AAEC" };
  const [page, words, picture] = outlookFiles("Bo", "<html></html>", "Größe\nzwei", [photo]);
  expect([page.name, words.name, picture.name]).toEqual(["Bo.htm", "Bo.txt", outlookPicture("Bo", photo)]);
  expect(new TextDecoder("utf-16le").decode(words.data as Uint8Array)).toBe("Größe\r\nzwei");
  expect([...(picture.data as Uint8Array)]).toEqual([0, 1, 2]);
});

it("makes a page to copy from that cannot be broken from inside", () => {
  const html = copyPage({ title: "</title><b>", lead: "<i>", button: "Copy", codeButton: "<u>", done: "</script>", refused: "x", heading: "<s>", steps: [{ program: "A&B<u>", lines: ["Click <strong>Save</strong>"] }], signature: "<table></table>", plain: "</script><script>alert(1)</script>", language: "en", rtl: false });
  expect(html.match(/<script>/g)).toHaveLength(1);
  expect(html.match(/<\/script>/g)).toHaveLength(1);
  expect(html).not.toMatch(/<b>|<i>|<u>|<s>/);
  expect(html).toContain("<li>Click <strong>Save</strong></li>");
  expect(() => new Function(/<script>([\s\S]*)<\/script>/.exec(html)?.[1] ?? "(")).not.toThrow();
});

it("reminds on the morning after a banner has ended, also over the turn of the year", () => {
  const ics = reminder({ until: "2026-12-31", title: "Copy, paste; done", text: `${"ü".repeat(90)}\nEnd`, now: new Date("2026-12-22T09:41:00.123Z") });
  expect(ics).toContain("DTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270102\r\n");
  expect(ics).toContain("SUMMARY:Copy\\, paste\\; done\r\n");
  expect(ics).toContain("DTSTAMP:20261222T094100Z");
  const lines = ics.split("\r\n");
  expect(lines.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  expect(ics.replace(/\r\n /g, "")).toContain(`DESCRIPTION:${"ü".repeat(90)}\\nEnd`);
});

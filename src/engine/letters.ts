// Files made of a finished signature: a letter to try it with, a folder for classic Outlook,
// a page a colleague can copy from, and a reminder for the day a banner ends.
import { esc, isEmail } from "./links";
import type { PictureKind } from "./types";
import type { ZipFile } from "./zip";

/* ------------------------------------------------------------ test letter */

const toBase64 = (bytes: Uint8Array): string => {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
};
const lines76 = (text: string): string => text.replace(/.{76}(?=.)/g, "$&\r\n");
const encoded = (text: string): string => lines76(toBase64(new TextEncoder().encode(text)));

/** Words in a header line may only be plain letters. Everything else travels in pieces of base64. */
export function headerWords(text: string): string {
  const clean = text.replace(/[\r\n\t]+/g, " ").trim();
  if (/^[\x20-\x7e]*$/.test(clean) && clean.length < 60) return clean;
  const pieces: string[] = [];
  let piece = "";
  for (const letter of clean) {
    if (new TextEncoder().encode(piece + letter).length > 42) {
      pieces.push(piece);
      piece = "";
    }
    piece += letter;
  }
  if (piece) pieces.push(piece);
  return pieces.map((one) => `=?utf-8?B?${toBase64(new TextEncoder().encode(one))}?=`).join("\r\n ");
}

export interface OwnPicture {
  kind: PictureKind;
  /** As a data address. */
  data: string;
}
const pictureParts = ({ data }: OwnPicture): { type: string; ending: string; base64: string } => {
  const [, type = "image/png", base64 = ""] = /^data:(image\/[a-z]+);base64,(.*)$/.exec(data) ?? [];
  return { type, ending: type === "image/jpeg" ? "jpg" : type.slice(6), base64 };
};

/** A picture inside a letter is called by this name. */
export const contentId = (kind: PictureKind): string => `${kind}@signature`;

interface Letter {
  /** Where the test goes: the person's own address. */
  to: string;
  subject: string;
  html: string;
  plain: string;
  date: Date;
  pictures?: readonly OwnPicture[];
}

/** A letter that is not sent yet (.eml). Outlook opens it ready to send, other programs show it. */
export function testLetter({ to, subject, html, plain, date, pictures = [] }: Letter): string {
  const [either, together] = ["=_signature_either", "=_signature_together"];
  const part = (type: string, body: string, extra: readonly string[] = []) => [`Content-Type: ${type}`, "Content-Transfer-Encoding: base64", ...extra, "", body, ""];
  const page = part('text/html; charset="utf-8"', encoded(html));
  const rich = pictures.length
    ? [
        `Content-Type: multipart/related; boundary="${together}"`,
        "",
        `--${together}`,
        ...page,
        ...pictures.flatMap((one) => {
          const { type, ending, base64 } = pictureParts(one);
          return [`--${together}`, ...part(type, lines76(base64), [`Content-ID: <${contentId(one.kind)}>`, `Content-Disposition: inline; filename="${one.kind}.${ending}"`])];
        }),
        `--${together}--`,
        "",
      ]
    : page;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getUTCDay()];
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][date.getUTCMonth()];
  return [
    "X-Unsent: 1",
    // An address with a line break in it could add lines of its own to the head of the letter.
    ...(isEmail(to) && /^[\x21-\x7e]+$/.test(to.trim()) ? [`To: ${to.trim()}`] : []),
    `Subject: ${headerWords(subject)}`,
    `Date: ${day}, ${date.getUTCDate()} ${month} ${date.getUTCFullYear()} ${date.toISOString().slice(11, 19)} +0000`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${either}"`,
    "",
    `--${either}`,
    ...part('text/plain; charset="utf-8"', encoded(plain)),
    `--${either}`,
    ...rich,
    `--${either}--`,
    "",
  ].join("\r\n");
}

/* -------------------------------------------------------- classic Outlook */

const utf16 = (text: string): Uint8Array => {
  const out = new Uint8Array(2 + text.length * 2);
  out.set([0xff, 0xfe]);
  for (let i = 0; i < text.length; i += 1) {
    out[2 + i * 2] = text.charCodeAt(i) & 255;
    out[3 + i * 2] = text.charCodeAt(i) >> 8;
  }
  return out;
};

const fromBase64 = (text: string): Uint8Array => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));

/** Where the pictures of "Wren.htm" are kept, as Outlook does it itself. */
export const outlookPicture = (stem: string, { kind, data }: OwnPicture): string => `${stem}_files/${kind}.${pictureParts({ kind, data }).ending}`;

/** The files Outlook for Windows keeps in its folder "Signatures". `page` and `plain` are complete. */
export function outlookFiles(stem: string, page: string, plain: string, pictures: readonly OwnPicture[] = []): ZipFile[] {
  return [
    { name: `${stem}.htm`, data: page },
    { name: `${stem}.txt`, data: utf16(plain.replace(/\r?\n/g, "\r\n")) },
    ...pictures.map((one) => ({ name: outlookPicture(stem, one), data: fromBase64(pictureParts(one).base64) })),
  ];
}

/* ------------------------------------------------- a page to copy from */

interface CopyPage {
  title: string;
  lead: string;
  /** Copies the signature as it looks. */
  button: string;
  /** Copies its HTML, for programs that ask for code. */
  codeButton: string;
  done: string;
  /** What to do when the browser refuses. */
  refused: string;
  heading: string;
  /** Each program with its steps, which are finished HTML. */
  steps: readonly { program: string; lines: readonly string[] }[];
  signature: string;
  plain: string;
  language: string;
  rtl: boolean;
}

/** One file per colleague: it shows the signature and copies it, without any program or account. */
export function copyPage(page: CopyPage): string {
  const words = JSON.stringify({ html: page.signature, plain: page.plain, done: page.done, refused: page.refused }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="${esc(page.language)}" dir="${page.rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<style>
body { margin: 0; background: #e9f0fa; color: #13284b; font: 17px/1.5 system-ui, "Segoe UI", sans-serif; }
main { max-width: 680px; margin: 0 auto; padding: 44px 20px 60px; }
h1 { font: 600 34px/1.12 Palatino, "Palatino Linotype", Georgia, serif; margin: 0 0 10px; }
h2 { font: 600 23px/1.2 Palatino, "Palatino Linotype", Georgia, serif; margin: 44px 0 10px; }
p { margin: 0 0 14px; }
#paper { background: #fff; padding: 30px; margin: 26px 0; overflow-x: auto; }
button { font: inherit; font-weight: 600; line-height: 1.2; min-height: 48px; padding: 10px 22px; margin: 0 0 10px; margin-inline-end: 10px; color: #fff; background: #1c55b0; border: 1.5px solid #1c55b0; border-radius: 2px; cursor: pointer; }
button[data-code] { color: #13284b; background: none; border-color: #13284b; }
button:focus-visible, summary:focus-visible { outline: 3px solid #1c55b0; outline-offset: 3px; }
[role=status] { display: block; min-height: 1.5em; }
details { border-top: 1px solid #bccbe2; }
details:last-of-type { border-bottom: 1px solid #bccbe2; }
summary { padding: 11px 0; font-weight: 600; cursor: pointer; }
ol { margin: 0 0 18px; padding-inline-start: 1.4em; }
li { margin: 0 0 7px; }
</style>
</head>
<body>
<main>
<h1>${esc(page.title)}</h1>
<p>${esc(page.lead)}</p>
<div id="paper">${page.signature}</div>
<button type="button">${esc(page.button)}</button><button type="button" data-code>${esc(page.codeButton)}</button>
<span role="status"></span>
<h2>${esc(page.heading)}</h2>
${page.steps.map((step) => `<details><summary>${esc(step.program)}</summary><ol>${step.lines.map((line) => `<li>${line}</li>`).join("")}</ol></details>`).join("\n")}
</main>
<script>
(function () {
  var words = ${words};
  var said = document.querySelector("[role=status]");
  var copy = function (code) {
    var give = function (event) {
      if (!code) event.clipboardData.setData("text/html", words.html);
      event.clipboardData.setData("text/plain", code ? words.html : words.plain);
      event.preventDefault();
    };
    var range = document.createRange();
    range.selectNodeContents(document.getElementById("paper"));
    var selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.addEventListener("copy", give);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
    document.removeEventListener("copy", give);
    if (ok) selection.removeAllRanges();
    said.textContent = ok ? words.done : words.refused;
  };
  [].forEach.call(document.querySelectorAll("button"), function (button) {
    button.addEventListener("click", function () { copy(button.hasAttribute("data-code")); });
  });
})();
</script>
</body>
</html>
`;
}

/* -------------------------------------------------------------- reminder */

/** An entry for a calendar (.ics) on the day after a banner has ended. */
export function reminder({ until, title, text, now }: { until: string; title: string; text: string; now: Date }): string {
  const next = (days: number): string => new Date(Date.parse(`${until}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10).replace(/-/g, "");
  const say = (words: string): string => words.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  /** No line of a calendar file may be longer than 75 bytes. */
  const fold = (line: string): string => {
    const pieces: string[] = [];
    let piece = "";
    for (const letter of line) {
      if (new TextEncoder().encode(piece + letter).length > 73) {
        pieces.push(piece);
        piece = "";
      }
      piece += letter;
    }
    return [...pieces, piece].join("\r\n ");
  };
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SignatureStudio//EN",
    "BEGIN:VEVENT",
    `UID:banner-${until}-${now.getTime()}@signaturestudio`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${next(1)}`,
    `DTEND;VALUE=DATE:${next(2)}`,
    `SUMMARY:${say(title)}`,
    `DESCRIPTION:${say(text)}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${say(title)}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}

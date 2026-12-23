// Reads HTML without a browser, so that the same code runs in the page, in a test and on a signature
// that somebody pastes from an old mail program. It never runs or shows what it reads.

export type Token = { kind: "open"; tag: string; attrs: Record<string, string>; closed: boolean } | { kind: "close"; tag: string } | { kind: "text"; text: string };

// The names of the letters 160 to 255, in their order.
const LATIN =
  "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml";
const NAMED: Record<string, string> = {
  ...Object.fromEntries(LATIN.split(" ").map((name, i) => [name, String.fromCharCode(160 + i)])),
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", euro: "€", trade: "™", hellip: "…", bull: "•", mdash: "—", ndash: "–",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", bdquo: "„", sbquo: "‚", lsaquo: "‹", rsaquo: "›",
  ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", zwnj: "\u200c", zwj: "\u200d", lrm: "\u200e", rlm: "\u200f", OElig: "Œ", oelig: "œ", Scaron: "Š", scaron: "š", Yuml: "Ÿ",
};

export const decode = (text: string): string =>
  text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z][a-z0-9]*));?/gi, (all, decimal?: string, hex?: string, name?: string) => {
    if (name) return Object.hasOwn(NAMED, name) ? NAMED[name] : all;
    const code = decimal ? Number(decimal) : Number.parseInt(hex ?? "", 16);
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "";
  });

/** Elements whose content is not for reading. */
const SILENT = /^(script|style|title|textarea|xml|noscript|template)$/;

export function tokens(html: string): Token[] {
  const list: Token[] = [];
  const say = (text: string) => {
    if (text) list.push({ kind: "text", text: decode(text) });
  };
  const next = /<!--[\s\S]*?(?:-->|$)|<[!?][^>]*>|<(\/?)([a-z][a-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  let at = 0;
  for (let found = next.exec(html); found; found = next.exec(html)) {
    say(html.slice(at, found.index));
    at = next.lastIndex;
    const [, slash, name, rest] = found;
    if (!name) continue;
    const tag = name.toLowerCase();
    if (slash) {
      list.push({ kind: "close", tag });
      continue;
    }
    if (SILENT.test(tag) && !/\/\s*$/.test(rest)) {
      const end = new RegExp(`</${tag}\\s*>`, "gi");
      end.lastIndex = at;
      at = end.exec(html) ? end.lastIndex : html.length;
      next.lastIndex = at;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const [, key, quoted, single, bare] of rest.matchAll(/([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      attrs[key.toLowerCase()] ??= decode(quoted ?? single ?? bare ?? "");
    }
    list.push({ kind: "open", tag, attrs, closed: /\/\s*$/.test(rest) || /^(br|img|hr|input|meta|link|col|wbr|area|base)$/.test(tag) });
  }
  say(html.slice(at));
  return list;
}

export function stylesOf(attrs: Record<string, string>): Record<string, string> {
  const styles: Record<string, string> = {};
  for (const entry of (attrs.style ?? "").split(/;(?![^(]*\))/)) {
    const colon = entry.indexOf(":");
    if (colon > 0) styles[entry.slice(0, colon).trim().toLowerCase()] = entry.slice(colon + 1).trim();
  }
  return styles;
}

const NAMES: Record<string, string> = { white: "#FFFFFF", black: "#000000", red: "#FF0000", blue: "#0000FF", green: "#008000", navy: "#000080", gray: "#808080", grey: "#808080", silver: "#C0C0C0", maroon: "#800000", purple: "#800080", teal: "#008080", orange: "#FFA500" };

/** A colour in any of the ways a mail program writes it, as #RRGGBB, or "". */
export function colourOf(text: string | undefined): string {
  const value = (text ?? "").trim().toLowerCase();
  const long = /#([0-9a-f]{6})\b/.exec(value);
  if (long) return `#${long[1].toUpperCase()}`;
  const short = /#([0-9a-f])([0-9a-f])([0-9a-f])\b/.exec(value);
  if (short) return `#${short.slice(1, 4).map((one) => one + one).join("")}`.toUpperCase();
  const rgb = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?/.exec(value);
  if (rgb) return rgb[4] === "0" ? "" : `#${rgb.slice(1, 4).map((one) => Math.min(255, Number(one)).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
  return value.split(/\s+/).map((word) => NAMES[word]).find(Boolean) ?? "";
}

/** How many lines of words stand below each other. Columns count once, by the longest of them. */
export function linesIn(html: string): number {
  const open = [{ tag: "", lines: 0, words: false, breaks: 0 }];
  for (const token of tokens(html)) {
    const now = open[open.length - 1];
    if (token.kind === "text") now.words ||= /[\p{L}\p{N}]/u.test(token.text);
    else if (token.kind === "open") {
      if (/^(table|tr|td)$/.test(token.tag)) open.push({ tag: token.tag, lines: 0, words: false, breaks: 0 });
      if (token.tag === "br") now.breaks += 1;
      // A row of small signs is a line as well.
      if (token.tag === "img") now.words ||= Number(token.attrs.height) < 40;
    } else if (token.tag === now.tag) {
      open.pop();
      const around = open[open.length - 1];
      const lines = now.lines + (now.words ? 1 + now.breaks : 0);
      around.lines = now.tag === "td" ? Math.max(around.lines, lines) : around.lines + lines;
    }
  }
  return open[0].lines;
}

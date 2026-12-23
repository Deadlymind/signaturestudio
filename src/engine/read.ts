// Reads a signature that already exists, whatever program made it, and says what it found and where
// it would put it. The person decides: every piece can go somewhere else or nowhere.
import { hslOf } from "./colour";
import { writeField } from "./fields";
import { colourOf, stylesOf, tokens } from "./html";
import { displayUrl, isEmail, safeImage, safeLink } from "./links";
import { FONT_OPTIONS } from "./looks";
import { NETWORKS, networkOf } from "./networks";
import { cleanText, LIMITS } from "./normal";
import { FIELDS, type FieldPath, type SignatureConfig, type SignatureStyle, type SocialNetwork } from "./types";
import { signatureLanguages, wordsOf } from "./words";

export interface Piece {
  id: string;
  text: string;
  /** Where it seems to belong, or "" when nobody can tell. */
  path: FieldPath | "";
}
export interface Reading {
  pieces: Piece[];
  socials: { network: SocialNetwork; url: string }[];
  style: Partial<SignatureStyle>;
  /** Pictures that were part of the old letter and have no public address. */
  lost: number;
}

interface Run {
  text: string;
  href: string;
  size: number;
  bold: boolean;
  colour: string;
  ground: string;
  font: string;
}
interface Picture {
  src: string;
  width: number;
  height: number;
  alt: string;
  href: string;
}
type Line = Run[];

/* -------------------------------------------------- from HTML to lines */

const BREAKS = /^(address|article|blockquote|br|center|dd|div|dl|dt|footer|h[1-6]|header|hr|li|ol|p|section|table|tbody|td|th|tr|ul)$/;
/** <font size="1"> to "7", in pixels. */
const OLD_SIZES = [10, 13, 16, 18, 24, 32, 48];

function pixels(value: string | undefined, now: number): number {
  const [, amount, unit] = /^([\d.]+)\s*(px|pt|em|rem|%)?/i.exec(value ?? "") ?? [];
  if (!amount) return now;
  const n = Number(amount);
  return unit === "pt" ? (n * 4) / 3 : unit === "em" ? n * now : unit === "%" ? (n * now) / 100 : unit === "rem" ? n * 16 : n;
}

/** Outlook and Google send people through an address of their own first. This is the one behind it. */
export function realAddress(href: string): string {
  try {
    const url = new URL(href);
    const inner = /safelinks\.protection\.outlook\.com$/.test(url.hostname) ? url.searchParams.get("url") : /^(www\.)?google\.[a-z.]+$/.test(url.hostname) && url.pathname === "/url" ? (url.searchParams.get("q") ?? url.searchParams.get("url")) : null;
    return inner && safeLink(inner) ? inner : href;
  } catch {
    return href;
  }
}

function linesOf(html: string): { lines: Line[]; pictures: Picture[]; edges: string[] } {
  const lines: Line[] = [[]];
  const pictures: Picture[] = [];
  /** Colours of rules and bars, which often carry the colour of a company. */
  const edges: string[] = [];
  const open: (Omit<Run, "text"> & { tag: string })[] = [{ tag: "", href: "", size: 16, bold: false, colour: "", ground: "", font: "" }];
  const end = () => {
    if (lines[lines.length - 1].length) lines.push([]);
  };
  for (const token of tokens(html)) {
    const now = open[open.length - 1];
    if (token.kind === "text") {
      const text = token.text.replace(/[\s\u00a0\u200b\ufeff]+/g, " ");
      if (text.trim()) lines[lines.length - 1].push({ text, href: now.href, size: now.size, bold: now.bold, colour: now.colour, ground: now.ground, font: now.font });
      else if (text && lines[lines.length - 1].length) lines[lines.length - 1].push({ ...now, text: " " });
      continue;
    }
    if (BREAKS.test(token.tag)) end();
    if (token.kind === "close") {
      const at = open.map((one) => one.tag).lastIndexOf(token.tag);
      if (at > 0) open.length = at;
      continue;
    }
    const { attrs, tag } = token;
    const styles = stylesOf(attrs);
    if (tag === "img") {
      const [width, height] = (["width", "height"] as const).map((side) => pixels(styles[side], 0) || Number.parseInt(attrs[side] ?? "", 10) || 0);
      pictures.push({ src: attrs.src ?? "", width, height, alt: (attrs.alt ?? "").trim(), href: now.href });
      continue;
    }
    if (token.closed) continue;
    for (const [name, value] of Object.entries(styles)) if (/^border(-(top|left|right|bottom))?(-color)?$/.test(name) && !/^0|none/.test(value)) edges.push(colourOf(value));
    const weight = styles["font-weight"];
    open.push({
      tag,
      href: tag === "a" && attrs.href ? realAddress(attrs.href.trim()) : now.href,
      size: tag === "font" && attrs.size ? (OLD_SIZES[Number(attrs.size) - 1] ?? now.size) : pixels(styles["font-size"], now.size),
      bold: weight ? /bold|[6-9]00/.test(weight) : now.bold || /^(b|strong|th|h[1-6])$/.test(tag),
      colour: colourOf(styles.color ?? attrs.color) || now.colour,
      ground: colourOf(styles["background-color"] ?? styles.background ?? attrs.bgcolor) || now.ground,
      font: styles["font-family"] ?? attrs.face ?? now.font,
    });
  }
  return { lines: lines.filter((line) => line.some((run) => run.text.trim())), pictures, edges: edges.filter(Boolean) };
}

/* -------------------------------------------------- from lines to fields */

const LABEL =
  /^(?:(m|mob(?:ile|il)?|cell?(?:ulare|ular)?|handy|m[oó]vil|portable|gsm|kom[oó]rka|hp|моб|сот)|(f|fax|faks|telefax|факс)|(t|p|o|d|tel(?:ephone|efon[eo]?|éfono)?|phone|office|direct|b[uü]ro|téléphone|teléfono|тел(?:ефон)?|e|e-?mail|mail|correo|w|web(?:site|seite)?|site|www|url|a|add(?:ress|resse)?|adr(?:esse|es)?|wa|whatsapp))\s*[.:：]+\s*/iu;
const PHONE = /(?:\+|00)?\(?\d[\d\s\u2010-\u2015().\/-]{5,}\d(?:\s*(?:ext\.?|x|#)\s*\d{1,6})?/;
const EMAIL = /[^\s@<>"(),;:|]+@[^\s@<>"(),;:|]+\.[^\s@<>"(),;:|.]{2,}/;
const SITE = /(?:https?:\/\/|www\.)[^\s|<>"]+|(?<![@\w.])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,18}(?:\/[^\s|]*)?(?![\w@])/i;
const MEETING = /(calendly\.com|cal\.com|meetings\.hubspot|zcal\.co|tidycal\.com|savvycal\.com|youcanbook\.me|acuityscheduling|bookwithme|bookings\.|calendar\.app\.google|calendar\.google)/i;
const MAPS = /(maps\.google\.|google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\.com|openstreetmap\.org)/i;
const NOTICE = /confidential|intended (solely|only)|vertraulich|confidentiel|confidencial|riservat|vertrouwelijk|poufn|конфиденциальн|конфіденційн/i;

/** The "at" of "Head of Partnerships at", when the company behind it stood in a line of its own. */
const HANGING = new RegExp(`\\s+(?:${signatureLanguages.map((language) => wordsOf(language).at).join("|")})$`);

const digits = (text: string): number => text.replace(/\D/g, "").length;
const plain = (text: string): string => text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
/** The name of a company as its address has it: "northwind" from www.northwind.co.uk. */
const stem = (address: string): string => {
  const parts = displayUrl(address.replace(/^.*@/, "")).split(/[/?#]/)[0].split(".");
  return plain(parts.length > 2 && (parts[parts.length - 2]?.length ?? 0) <= 3 ? parts[parts.length - 3] : (parts[parts.length - 2] ?? ""));
};

/** A line of a plain letter. "Book a call: https://…" is a link with its words. */
const asHtml = (line: string): string => {
  const safe = line.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const [, words, address] = /^\s*(.{2,60}?)\s*[:：]\s*(https?:\/\/\S+)\s*$/.exec(safe) ?? [];
  return address && (!LABEL.test(safe.trim()) || address.includes("//wa.me/")) ? `<a href="${address.replace(/"/g, "%22")}">${words}</a>` : safe;
};

const unescaped = (address: string): string => {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
};

export function readSignature(source: string): Reading {
  const html = /<[a-z!][^>]*>/i.test(source) ? source : source.split(/\r?\n/).map(asHtml).join("<br>");
  const { lines, pictures, edges } = linesOf(html);
  const found: { text: string; path: FieldPath | "" }[] = [];
  const socials: Reading["socials"] = [];
  const taken = new Set<string>();
  const put = (path: FieldPath | "", text: string) => {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean || (path && taken.has(path)) || (!path && found.some((one) => one.text === clean))) return;
    if (path) taken.add(path);
    found.push({ path, text: path ? cleanText(clean, FIELDS[path]) : clean });
  };
  const putPhone = (text: string, label: string) => {
    const mobile = LABEL.exec(`${label}:`)?.[1] !== undefined;
    if (LABEL.exec(`${label}:`)?.[2]) return put("", `${label} ${text}`);
    if (mobile && !taken.has("details.mobile")) return put("details.mobile", text);
    put(taken.has("details.phone") ? (taken.has("details.mobile") ? "" : "details.mobile") : "details.phone", text);
  };
  const putSocial = (href: string): boolean => {
    const network = networkOf(href);
    if (!network || /\/(share|sharer|intent)\b/.test(href)) return false;
    if (!socials.some((one) => one.network === network)) socials.push({ network, url: href });
    return true;
  };

  // Links say what they are. What they said is gone from the text afterwards.
  const texts = lines.map((line) => {
    let label = "";
    const rest: Line = [];
    for (const run of line) {
      const text = run.text.trim();
      const { href } = run;
      if (/^mailto:/i.test(href)) {
        const address = unescaped(href.slice(7).split("?")[0]) || text;
        put("details.email", isEmail(text) ? text : address);
      } else if (/^(tel|callto):/i.test(href)) putPhone(digits(text) >= 5 ? text : unescaped(href.replace(/^[a-z]+:/i, "").split(";")[0]), label);
      else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) {
        const url = new URL(href);
        put("whatsapp.number", `+${(url.searchParams.get("phone") ?? url.pathname).replace(/\D/g, "")}`);
        put("whatsapp.message", url.searchParams.get("text") ?? "");
        put("whatsapp.label", text);
      } else if (MAPS.test(href)) put("details.address", text);
      else if (/^https?:/i.test(href) && putSocial(href)) continue;
      else if (/^https?:/i.test(href) && MEETING.test(href)) {
        put("meeting.text", text);
        put("meeting.url", href);
      } else if (/^https?:/i.test(href) && !EMAIL.test(text)) {
        const same = stem(text) !== "" && stem(text) === stem(href);
        if (same && SITE.test(text)) put("details.website", href.replace(/\/$/, ""));
        else if (text.length <= 60 && !taken.has("cta.url")) {
          put("cta.text", text);
          put("cta.url", href);
        } else rest.push(run);
      } else {
        rest.push(run);
        label = LABEL.test(text) ? text : /[:：]$/.test(text) ? text : label;
        continue;
      }
      // The label in front of a link that has been read belongs to it.
      const last = rest[rest.length - 1];
      if (last && LABEL.test(`${last.text.trim()} `) && last.text.trim().length <= 16) rest.pop();
      label = "";
    }
    return rest;
  });

  // Then the words that were no links.
  const words: { text: string; size: number; bold: boolean }[] = [];
  let hanging = "";
  for (const line of texts) {
    const size = Math.max(0, ...line.filter((run) => run.text.trim()).map((run) => run.size));
    const whole = line.map((run) => run.text).join("").replace(/\s+/g, " ").trim();
    if (whole.length > 140 || NOTICE.test(whole)) {
      put("disclaimer.text", whole);
      continue;
    }
    const chunks = line.reduce<{ text: string; bold: boolean; size: number }[]>((list, run) => {
      const last = list[list.length - 1];
      if (last && last.bold === run.bold && last.size === run.size) last.text += run.text;
      else if (run.text.trim() || last) list.push({ text: run.text, bold: run.bold, size: run.size });
      return list;
    }, []);
    for (const chunk of chunks) {
      for (const raw of chunk.text.split(/\s*[|•·▪■]\s*|\s+[–—]\s+|\s{3,}/)) {
        const text = `${hanging}${raw}`.replace(/^[\s,;–—-]+|[\s,;–—-]+$/g, "");
        hanging = "";
        if (!text) continue;
        const label = LABEL.exec(`${text} `);
        const said = label ? text.slice(label[0].trimEnd().length).trim() : text;
        // "T:" in one cell and the number in the next.
        if (label && !said) {
          hanging = `${text} `;
          continue;
        }
        const [email, phone, site] = [EMAIL.exec(said)?.[0], PHONE.exec(said)?.[0].trim(), SITE.exec(said)?.[0]];
        if (email) put("details.email", email);
        else if (phone && digits(phone) >= 7 && (label || digits(phone) * 2 > plain(said).length)) putPhone(phone, label?.[0] ?? "");
        else if (site && safeLink(site) && (label || site.length > said.length - 3)) {
          if (!putSocial(safeLink(site))) put("details.website", site);
        } else if (label && /^a/i.test(label[0])) put("details.address", said);
        else words.push({ text: said, size: size > chunk.size ? chunk.size : size, bold: chunk.bold });
      }
    }
  }

  // What is left are names, jobs and streets. The name is the largest of the first lines.
  const spoken = words.filter(({ text }) => /\p{L}{2}/u.test(text));
  const heads = spoken.slice(0, 5).filter(({ text }) => !/\d/.test(text) && text.length <= 60);
  const biggest = Math.max(0, ...heads.map((one) => one.size));
  const name = heads.find((one) => one.size === biggest && one.bold) ?? heads.find((one) => one.size === biggest);
  const company = plain(pictures.find((one) => one.alt && !/logo|photo|image|picture|^\d/i.test(one.alt) && plain(one.alt) !== plain(name?.text ?? ""))?.alt ?? "");
  const site = stem(found.find((one) => one.path === "details.website")?.text ?? found.find((one) => one.path === "details.email")?.text ?? "");
  const isCompany = (text: string): boolean => {
    const own = plain(text);
    return own.length > 2 && ((company !== "" && own === company) || (site.length > 2 && (own.includes(site) || site.includes(own))));
  };
  const rest = spoken.filter((one) => one !== name);
  if (name) {
    const [, before, inside, after] = /^(.*?)\s*\(([^)]{2,30})\)\s*(.*)$/.exec(name.text) ?? [];
    const pronouns = inside && /\/|^(she|he|they|sie|er|elle|il|ella|él|lei|lui)$/i.test(inside);
    put("details.fullName", pronouns ? `${before} ${after}` : name.text);
    if (pronouns) put("details.pronouns", inside);
  }
  const small = rest.findIndex(({ text }) => /^\([^)]*\/[^)]*\)$/.test(text));
  if (small >= 0) put("details.pronouns", rest.splice(small, 1)[0].text.slice(1, -1));
  const firm = rest.find((one) => isCompany(one.text)) ?? rest.slice(0, 4).find((one) => one.bold && !/\d/.test(one.text) && rest.some((other) => other !== one && !other.bold));
  for (const one of rest) {
    const { text } = one;
    const at = /^(.{2,}?)\s+(?:at|@|bei|chez|presso|bij)\s+(.{2,})$/.exec(text);
    if (at && (one === firm || !firm)) {
      put("details.jobTitle", at[1]);
      put("details.company", at[2]);
    } else if (one === firm) put("details.company", text);
    else if (/\d/.test(text) && /[,\s]/.test(text) && /\p{L}{2}/u.test(text)) put(taken.has("details.address") ? "" : "details.address", text);
    else if (!taken.has("details.jobTitle")) put("details.jobTitle", text.replace(HANGING, ""));
    else if (!taken.has("details.department") && one.size <= biggest) put("details.department", text);
    else put("", text);
  }

  const { photo, logo, banner, lost } = sortPictures(pictures, putSocial);
  if (photo) put("details.photoUrl", photo.src);
  if (logo) {
    put("details.logoUrl", logo.src);
    if (/^https?:/i.test(logo.href) && !networkOf(logo.href)) {
      if (!taken.has("details.website")) put("details.website", logo.href.replace(/\/$/, ""));
      else if (stem(logo.href) !== stem(found.find((one) => one.path === "details.website")?.text ?? "")) put("details.logoLinkUrl", logo.href);
    }
  }
  if (banner) {
    put("banner.imageUrl", banner.src);
    put("banner.linkUrl", banner.href);
    put("banner.alt", banner.alt);
  }
  // In the order of the form, and at the end what nobody could tell.
  const order = Object.keys(FIELDS);
  const place = ({ path }: { path: string }) => (path ? order.indexOf(path) : order.length);
  return { pieces: [...found].sort((a, b) => place(a) - place(b)).map((one, i) => ({ ...one, id: `${i}` })), socials, style: { ...styleOf(lines.flat(), edges, name), ...(photo?.width ? { photoSize: clamp(photo.width, LIMITS.photoSize) } : {}), ...(logo?.width ? { logoWidth: clamp(logo.width, LIMITS.logoWidth) } : {}) }, lost };
}

function sortPictures(pictures: readonly Picture[], putSocial: (href: string) => boolean) {
  let [photo, logo, banner]: (Picture | undefined)[] = [];
  let lost = 0;
  for (const one of pictures) {
    // Dots of three pixels count who opens a letter. They stay behind.
    if ((one.width && one.width <= 3) || (one.height && one.height <= 3)) continue;
    if (/^https?:/i.test(one.href) && putSocial(one.href)) continue;
    if (/icons8\.com|\/icons?\//i.test(one.src) || (one.width > 0 && one.width <= 34)) continue;
    if (!safeImage(one.src)) {
      lost += 1;
      continue;
    }
    const ratio = one.width && one.height ? one.width / one.height : 0;
    if (!banner && one.width >= 260 && (ratio === 0 || ratio > 2)) banner = one;
    else if (!photo && ((ratio > 0.8 && ratio < 1.25 && one.width >= 40) || /photo|portrait|avatar|headshot/i.test(one.src + one.alt))) photo = one;
    else if (!logo) logo = one;
  }
  return { photo, logo, banner, lost };
}

const clamp = (n: number, [min, max]: readonly [number, number]): number => Math.min(max, Math.max(min, Math.round(n)));

/** The colours and the type most letters are set in. */
function styleOf(runs: readonly Run[], edges: readonly string[], name?: { size: number }): Partial<SignatureStyle> {
  const ranked = <T extends string | number>(of: (run: Run) => T | ""): T[] => {
    const count = new Map<T, number>();
    for (const run of runs) {
      const value = of(run);
      if (value !== "") count.set(value, (count.get(value) ?? 0) + run.text.trim().length);
    }
    return [...count].sort((a, b) => b[1] - a[1]).map(([value]) => value);
  };
  const most = <T extends string | number>(of: (run: Run) => T | ""): T | undefined => ranked(of)[0];
  const strong = (hex: string): boolean => {
    const [, s, l] = hslOf(hex);
    return s > 0.3 && l > 0.12 && l < 0.7;
  };
  const text = most((run) => (run.colour && hslOf(run.colour)[2] < 0.45 && !run.href ? run.colour : ""));
  // Rules and buttons come first, then whatever else is a real colour and not the colour of the words.
  const strongest = [...edges, ...ranked((run) => run.ground), ...ranked((run) => run.colour)].filter(strong);
  const accent = strongest.find((hex) => hex !== text) ?? strongest[0];
  const size = most((run) => (run.text.trim().length > 1 ? Math.round(run.size) : ""));
  const family = most((run) => run.font.split(",")[0].replace(/["']/g, "").trim().toLowerCase());
  const font = FONT_OPTIONS.find((option) => option.label.toLowerCase() === family);
  return {
    ...(accent && { accentColor: accent }),
    ...(text && { textColor: text }),
    ...(font && { fontFamily: font.value }),
    ...(size && { fontSize: clamp(size, LIMITS.fontSize) }),
    ...(name && size && { nameSize: clamp(Math.max(name.size, size), LIMITS.nameSize) }),
  };
}

/* ------------------------------------------------------------ taking over */

/** Puts what was found into a signature. Fields that belong to the old person and were not found become empty. */
export function takeOver(config: SignatureConfig, pieces: readonly Piece[], socials: Reading["socials"], style: Partial<SignatureStyle> = {}): SignatureConfig {
  const { details } = config;
  let next: SignatureConfig = {
    ...config,
    details: { ...(Object.fromEntries(Object.keys(details).map((key) => [key, ""])) as unknown as SignatureConfig["details"]) },
    socials: [...socials.map((one) => ({ ...one, enabled: true })), ...config.socials.filter((one) => !socials.some((other) => other.network === one.network)).map((one) => ({ ...one, enabled: false, url: "" }))],
    local: { photo: "", logo: "", banner: "" },
    variants: [],
    style: { ...config.style, ...style },
  };
  for (const { path, text } of pieces) if (path) next = writeField(next, path, cleanText(text, FIELDS[path]));
  const has = (path: FieldPath) => pieces.some((one) => one.path === path);
  return {
    ...next,
    whatsapp: { ...next.whatsapp, enabled: has("whatsapp.number") },
    cta: { ...next.cta, enabled: has("cta.text") && has("cta.url") },
    meeting: { ...next.meeting, enabled: has("meeting.text") && has("meeting.url") },
    banner: { ...next.banner, enabled: has("banner.imageUrl"), until: "" },
    disclaimer: { ...next.disclaimer, enabled: has("disclaimer.text") },
  };
}

/* ------------------------------------------------------------- vCard files */

/** The same reading from a contact card (.vcf). */
export function readCard(text: string): Reading {
  const pieces: Piece[] = [];
  const socials: Reading["socials"] = [];
  const put = (path: FieldPath, value: string) => {
    if (value.trim() && !pieces.some((one) => one.path === path)) pieces.push({ id: `${pieces.length}`, path, text: cleanText(value.trim(), FIELDS[path]) });
  };
  const plainText = (value: string) => value.replace(/\\n/gi, ", ").replace(/\\([,;\\])/g, "$1");
  for (const line of text.replace(/\r\n?/g, "\n").replace(/=\n/g, "").replace(/\n[ \t]/g, "").split("\n")) {
    const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    if (colon < 1) continue;
    const [name, ...options] = line.slice(0, colon).toUpperCase().replace(/^ITEM\d+\./, "").split(";");
    let value = line.slice(colon + 1);
    if (options.some((option) => option.includes("QUOTED-PRINTABLE"))) {
      const bytes = value.replace(/=([0-9A-F]{2})/gi, (_, hex: string) => `%${hex}`);
      try {
        value = decodeURIComponent(bytes);
      } catch {
        // Another alphabet: the letters stay as they came.
      }
    }
    const type = options.join(";");
    const parts = value.split(/(?<!\\);/).map(plainText);
    if (name === "FN") put("details.fullName", plainText(value));
    else if (name === "TITLE") put("details.jobTitle", plainText(value));
    else if (name === "ORG") {
      put("details.company", parts[0]);
      put("details.department", parts[1] ?? "");
    } else if (name === "TEL" && !/FAX/.test(type)) put(/CELL|MOBILE/.test(type) ? "details.mobile" : "details.phone", plainText(value).replace(/^tel:/i, ""));
    else if (name === "EMAIL") put("details.email", plainText(value));
    else if (name === "URL" || name === "X-SOCIALPROFILE") {
      const network = networkOf(value);
      if (network && !socials.some((one) => one.network === network)) socials.push({ network, url: plainText(value) });
      else if (!network) put("details.website", plainText(value));
    } else if (name === "ADR") put("details.address", parts.slice(1).filter((one) => one.trim()).join(", "));
    else if (name === "PHOTO" && safeImage(value)) put("details.photoUrl", value);
  }
  return { pieces, socials, style: {}, lost: 0 };
}

export const networkName = (network: SocialNetwork): string => NETWORKS[network].label;

/**
 * Email signature HTML engine.
 *
 * Rules every template follows (email clients are far more limited than browsers):
 *  - Layout is done with nested <table role="presentation"> only — no flexbox, grid, floats.
 *    Tables use border-collapse:separate + cellspacing=0: with "collapse", browsers ignore
 *    border-radius on cells, which squares off buttons, badges and cards.
 *  - All CSS is inline. No <style>, no classes, no external CSS, no JavaScript.
 *  - Only widely supported properties: font-*, color, background-color, padding, border,
 *    border-radius (ignored by Outlook desktop, degrades to square), line-height.
 *  - Alignment uses the HTML `align` attribute (not CSS text-align) because it aligns both text
 *    and block children (images, nested tables) in every client.
 *  - Every <img> has explicit width (and height where the ratio is known), border:0 and
 *    display:block, and must be an absolute http(s) URL.
 *  - All user text is HTML-escaped; all URLs are scheme-checked so `javascript:` etc. can
 *    never end up in a signature.
 *  - Output is compact to stay below Gmail's 10,000 character signature limit.
 */
import { CONTACT_ICONS, NETWORKS, WHATSAPP_BRAND, iconUrl } from "./constants";
import { locale, rtl, t } from "@/i18n";
import type { Alignment, SignatureConfig, SignatureDetails, SignatureStyle, TemplateId } from "./types";

/* ------------------------------------------------------------------ utils */

export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Returns a safe absolute link URL, or "" when the input is unusable/unsafe. */
export function safeLink(raw: string): string {
  const url = raw.trim();
  if (!url) return "";
  if (/^(https?:|mailto:|tel:)/i.test(url)) {
    if (/^(https?:\/*|mailto:|tel:)$/i.test(url)) return ""; // only the scheme, nothing to open
    // encodeURI turns an existing "%20" into "%2520": put those escapes back.
    return /[\s<>"']/.test(url)
      ? encodeURI(url).replace(/%25(?=[0-9a-f]{2})/gi, "%").replace(/"/g, "%22").replace(/'/g, "%27")
      : url;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return ""; // javascript:, data:, file:, etc.
  if (url.startsWith("//")) return `https:${url}`;
  // Bare domain like "example.com/path"
  if (/^[^\s/@]+\.[^\s/]+/.test(url)) return `https://${url.replace(/[\s"'<>]/g, (letter) => `%${letter.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`)}`;
  return "";
}

/** The "(0)" in "+44 (0)20" is not dialled from abroad, and "00" is another way to write "+". */
const international = (number: string): string => number.replace(/^(\s*\(?\s*(?:\+|00)[\d\s./-]*\)?[\s./-]*)\(\s*0\s*\)/, "$1").replace(/^\s*\(?\s*00(?=[\s./-]*[1-9])/, "+");

/** "1-800-PIGEONS": such letters stand for the keys they are printed on. Words behind a whole number do not. */
const KEYS = "22233344455566677778889999";
const spelled = (phone: string): string =>
  /^[+\d\s().-]*\d[\s.-]+[A-Z]{4,}[\dA-Z\s-]*$/.test(phone) && phone.replace(/\D/g, "").length < 7 ? phone.replace(/[A-Z]/g, (letter) => KEYS[letter.charCodeAt(0) - 65]) : phone;

/** Image URLs must be absolute http(s). Anything else (data:, file:, relative) is dropped. */
export function safeImage(raw: string): string {
  // A space or an apostrophe in the address is encoded instead of making the picture vanish without a word.
  const url = raw.trim().replace(/ /g, "%20").replace(/'/g, "%27");
  if (!/^https?:\/\/[^\s"'<>]+$/i.test(url)) return "";
  return url;
}

export function telHref(written: string): string {
  const phone = spelled(written.trim());
  // "ext. 12" is an extension, not more digits to dial.
  // The mark must not follow a letter: the "x" of "Fax 020 7946 0958" is not an extension.
  const mark = /(^|[^a-z])\s*(?:ext\.?|extension|x|#)\s*(?=\d)/i.exec(phone);
  const main = mark ? phone.slice(0, mark.index + mark[1].length) : phone;
  const ext = mark ? phone.slice(mark.index + mark[0].length) : undefined;
  let digits = international(main)
    .replace(/[^\d+]/g, "")
    .replace(/(?!^)\+.*$/, ""); // a second "+" starts a second number
  // No number has more than 15 digits: "A, B" without "+" keeps the first.
  if (digits.replace("+", "").length > 15) digits = main.split(/[/,;|]|\bor\b/i)[0].replace(/[^\d+]/g, "");
  if (!digits) return "";
  const extension = ext?.match(/^\d+/)?.[0];
  return `tel:${digits}${extension ? `;ext=${extension}` : ""}`;
}

export function whatsappHref(number: string, message: string): string {
  // wa.me wants the country code first: no "(0)", no "00" prefix.
  const digits = international(number).replace(/\D/g, "");
  if (!digits) return "";
  const text = message.trim() ? `?text=${encodeURIComponent(message.trim())}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Mix `hex` towards `toward` by `amount` (0..1). Used to derive tints without CSS opacity. */
export function mix(hex: string, toward: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(toward);
  const out = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** Perceived luminance 0..1 — used to pick readable text on accent backgrounds. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/* ---------------------------------------------------------------- context */

interface Ctx {
  c: SignatureConfig;
  d: SignatureDetails;
  s: SignatureStyle;
  font: string;
  fs: number;
  accent: string;
  text: string;
  muted: string;
  /** gap between sections */
  gap: number;
  /** gap between lines inside a section */
  lineGap: number;
  /** horizontal gap between columns */
  colGap: number;
  align: Alignment;
  onAccent: string;
}

function createCtx(c: SignatureConfig): Ctx {
  const s = c.style;
  return {
    c,
    d: c.details,
    s,
    // double quotes would break the style="" attribute
    font: s.fontFamily.replace(/"/g, "'"),
    fs: s.fontSize,
    accent: s.accentColor,
    text: s.textColor,
    muted: s.mutedColor,
    gap: s.spacing,
    lineGap: Math.max(1, Math.round(s.spacing / 4)),
    colGap: Math.round(s.spacing * 1.6),
    align: s.alignment,
    onAccent: luminance(s.accentColor) > 0.62 ? "#111827" : "#FFFFFF",
  };
}

interface TextOpts {
  size?: number;
  color?: string;
  bold?: boolean;
  extra?: string;
}

/** Inline text style. font-family is repeated deliberately: Outlook does not inherit it into tables. */
function ts(x: Ctx, o: TextOpts = {}): string {
  const size = o.size ?? x.fs;
  return `font-family:${x.font};font-size:${size}px;line-height:${Math.round(size * 1.4)}px;color:${o.color ?? x.text};${o.bold ? "font-weight:bold;" : ""}${o.extra ?? ""}`;
}

function table(inner: string, opts: { style?: string; attrs?: string } = {}): string {
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation"${opts.attrs ?? ""} style="border-collapse:separate;border-spacing:0;${opts.style ?? ""}">${inner}</table>`;
}

const alignAttr = (a: Alignment) => (a === "left" ? "" : ` align="${a}"`);
const tableAlign = (a: Alignment) => (a === "center" ? ` align="center"` : "");
const endPadding = (gap: number, bottom = 0) =>
  rtl() ? `0 0 ${bottom}px ${gap}px` : `0 ${gap}px ${bottom}px 0`;
const startSide = () => rtl() ? "right" : "left";
const startPadding = (gap: number) => rtl() ? `0 ${gap}px 0 0` : `0 0 0 ${gap}px`;

/** Stack blocks vertically, `gap` px apart. Empty blocks are skipped. */
function stack(x: Ctx, blocks: (string | false | null | undefined)[], gap: number, align: Alignment = "left"): string {
  const items = blocks.filter((b): b is string => Boolean(b));
  if (!items.length) return "";
  const rows = items
    .map(
      (b, i) =>
        `<tr><td${alignAttr(align)} style="padding:${i === 0 ? 0 : gap}px 0 0 0;">${b}</td></tr>`,
    )
    .join("");
  return table(rows, { attrs: tableAlign(align) });
}

function link(href: string, label: string, style: string): string {
  return href ? `<a href="${esc(href)}" target="_blank" style="${style}text-decoration:none;">${label}</a>` : `<span style="${style}">${label}</span>`;
}

/* ----------------------------------------------------------------- blocks */

function photo(x: Ctx, size = x.s.photoSize): string {
  const src = safeImage(x.d.photoUrl);
  if (!src) return "";
  const radius = x.s.photoShape === "circle" ? "50%" : x.s.photoShape === "rounded" ? `${Math.round(size * 0.16)}px` : "0";
  return `<img src="${esc(src)}" width="${size}" height="${size}" alt="${esc(x.d.fullName || t("Photo"))}" style="display:block;width:${size}px;height:${size}px;border:0;border-radius:${radius};">`;
}

function logo(x: Ctx, width = x.s.logoWidth): string {
  const src = safeImage(x.d.logoUrl);
  if (!src) return "";
  const img = `<img src="${esc(src)}" width="${width}" alt="${esc(x.d.company || t("Logo"))}" style="display:block;width:${width}px;max-width:${width}px;height:auto;border:0;">`;
  const href = safeLink(x.d.logoLinkUrl) || safeLink(x.d.website);
  return href ? `<a href="${esc(href)}" target="_blank" style="text-decoration:none;">${img}</a>` : img;
}

interface IdentityOpts {
  align?: Alignment;
  nameColor?: string;
  companyColor?: string;
  showCompany?: boolean;
  nameSize?: number;
  /** "Title at Company" on one line */
  combined?: boolean;
}

function identity(x: Ctx, o: IdentityOpts = {}): string {
  const { d } = x;
  const nameSize = o.nameSize ?? x.s.nameSize;
  const name = d.fullName.trim()
    ? `<span style="${ts(x, { size: nameSize, color: o.nameColor ?? x.text, bold: true })}">${esc(d.fullName)}</span>${
        d.pronouns.trim() ? `<span style="${ts(x, { size: Math.max(10, x.fs - 1), color: x.muted })}">&nbsp;(${esc(d.pronouns)})</span>` : ""
      }`
    : "";
  const titleParts = [d.jobTitle, d.department].map((v) => v.trim()).filter(Boolean).map(esc);
  const showCompany = o.showCompany !== false && d.company.trim();
  const companyHtml = showCompany
    ? `<span style="${ts(x, { color: o.companyColor ?? x.text, bold: true })}">${esc(d.company)}</span>`
    : "";
  if (o.combined) {
    const line = [titleParts.join(rtl() ? "، " : ", "), companyHtml].filter(Boolean).join(`<span style="color:${x.muted};"> ${esc(t("at"))} </span>`);
    return stack(x, [name, line && `<span style="${ts(x, { color: x.muted })}">${line}</span>`], x.lineGap, o.align);
  }
  const title = titleParts.length
    ? `<span style="${ts(x, { color: x.muted })}">${titleParts.join(`<span style="color:${x.accent};">&nbsp;|&nbsp;</span>`)}</span>`
    : "";
  return stack(x, [name, title, companyHtml], x.lineGap, o.align);
}

type ContactKey = keyof typeof CONTACT_ICONS;
interface ContactItem {
  key: ContactKey;
  word: string;
  letter: string;
  text: string;
  href: string;
}

export function contactItems(c: SignatureConfig): ContactItem[] {
  const d = c.details;
  const items: ContactItem[] = [];
  if (d.phone.trim()) items.push({ key: "phone", word: "Phone", letter: "T", text: d.phone.trim(), href: telHref(d.phone) });
  if (d.mobile.trim()) items.push({ key: "mobile", word: "Mobile", letter: "M", text: d.mobile.trim(), href: telHref(d.mobile) });
  if (d.email.trim()) items.push({ key: "email", word: "Email", letter: "E", text: d.email.trim(), href: `mailto:${encodeURIComponent(d.email.trim().replace(/[\s"<>]/g, "")).replace(/%40/g, "@").replace(/%2B/g, "+").replace(/'/g, "%27")}` });
  const web = safeLink(d.website);
  if (web) items.push({ key: "website", word: "Web", letter: "W", text: displayUrl(d.website.trim()), href: web });
  if (c.whatsapp.enabled) {
    const href = whatsappHref(c.whatsapp.number, c.whatsapp.message);
    if (href) items.push({ key: "whatsapp", word: "WhatsApp", letter: "WA", text: c.whatsapp.label.trim() || c.whatsapp.number, href });
  }
  if (d.address.trim()) {
    items.push({
      key: "address",
      word: "Address",
      letter: "A",
      text: d.address.trim(),
      href: `https://maps.google.com/?q=${encodeURIComponent(d.address.trim())}`,
    });
  }
  return items.map((item) => ({
    ...item,
    word: item.key === "whatsapp" ? item.word : t(item.word),
    letter: item.key === "whatsapp" ? item.letter + labelSuffix() : t(`${item.letter}:`),
  }));
}

function contactIcon(x: Ctx, item: ContactItem, inline: boolean): string {
  const size = Math.round(x.fs * 1.08);
  const color = item.key === "whatsapp" ? WHATSAPP_BRAND : x.accent;
  return `<img src="${iconUrl(CONTACT_ICONS[item.key], color, 64)}" width="${size}" height="${size}" alt="${esc(item.word)}" style="${inline ? "display:inline-block;vertical-align:middle;" : "display:block;"}width:${size}px;height:${size}px;border:0;">`;
}

function labelSuffix(): string {
  switch (locale()) {
    case "fr": return "\u00a0:";
    case "ja":
    case "zh": return "：";
    default: return ":";
  }
}

function textLabel(x: Ctx, item: ContactItem): string {
  const mode = x.s.contactLabelStyle;
  if (mode === "letter") return `<span style="${ts(x, { color: x.accent, bold: true })}">${esc(item.letter)}</span>&nbsp;`;
  if (mode === "word") return `<span style="${ts(x, { color: x.muted })}">${esc(item.word)}${labelSuffix()}</span>&nbsp;`;
  return "";
}

function contactLink(x: Ctx, item: ContactItem, color = x.text): string {
  const isolate = rtl() && item.key !== "address" && item.key !== "whatsapp";
  const text = isolate ? `<span dir="ltr">${esc(item.text)}</span>` : esc(item.text);
  return link(item.href, text, ts(x, { color }));
}

/** One contact per row. */
function contactsStacked(x: Ctx, items = contactItems(x.c), align: Alignment = "left", color = x.text): string {
  if (!items.length) return "";
  const icons = x.s.contactLabelStyle === "icon";
  const rows = items
    .map((item, i) => {
      const pad = i === items.length - 1 ? 0 : x.lineGap + 1;
      if (icons) {
        return `<tr><td valign="middle" style="padding:${endPadding(8, pad)};width:${Math.round(x.fs * 1.08)}px;">${contactIcon(x, item, false)}</td><td valign="middle"${alignAttr(align)} style="padding:0 0 ${pad}px 0;">${contactLink(x, item, color)}</td></tr>`;
      }
      return `<tr><td${alignAttr(align)} style="padding:0 0 ${pad}px 0;">${textLabel(x, item)}${contactLink(x, item, color)}</td></tr>`;
    })
    .join("");
  return table(rows, { attrs: tableAlign(align) });
}

/** All contacts on one wrapping line, separated by an accent divider. */
/** The contact line in its span, or nothing when every contact field is empty (an empty span left a blank row). */
function contactsRow(x: Ctx): string {
  const inner = contactsInline(x);
  return inner ? `<span style="${ts(x)}">${inner}</span>` : "";
}

function contactsInline(x: Ctx, items = contactItems(x.c), color = x.text): string {
  if (!items.length) return "";
  const sep = `<span style="${ts(x, { color: x.accent })}">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`;
  return items
    .map((item) => {
      const label = x.s.contactLabelStyle === "icon" ? `${contactIcon(x, item, true)}&nbsp;` : textLabel(x, item);
      return `${label}${contactLink(x, item, color)}`;
    })
    .join(sep);
}

/** Contacts in two side-by-side columns. */
function contactsGrid(x: Ctx): string {
  const items = contactItems(x.c);
  if (items.length < 3) return contactsStacked(x, items);
  const address = items.filter((i) => i.key === "address");
  const rest = items.filter((i) => i.key !== "address");
  const half = Math.ceil(rest.length / 2);
  const grid = table(
    `<tr><td valign="top" style="padding:${endPadding(x.colGap)};">${contactsStacked(x, rest.slice(0, half))}</td><td valign="top">${contactsStacked(x, rest.slice(half))}</td></tr>`,
  );
  return stack(x, [grid, address.length ? contactsStacked(x, address) : ""], x.lineGap + 1);
}

function socialLinks(c: SignatureConfig) {
  return c.socials
    .filter((s) => s.enabled)
    .map((s) => ({ ...s, href: safeLink(s.url), meta: NETWORKS[s.network] }))
    .filter((s) => s.href);
}

function socials(x: Ctx, align: Alignment = "left", forceColor?: string): string {
  const list = socialLinks(x.c);
  if (!list.length) return "";
  const size = x.s.socialIconSize;
  const mode = x.s.socialIconStyle;

  if (mode === "text") {
    const sep = `<span style="${ts(x, { color: x.muted })}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>`;
    return list.map((s) => link(s.href, esc(s.meta.short), ts(x, { color: forceColor ?? x.accent, bold: true }))).join(sep);
  }

  const space = Math.max(4, Math.round(size * 0.35));
  const cells = list
    .map((s, i) => {
      const pad = i === list.length - 1 ? 0 : space;
      const alt = esc(s.meta.label);
      if (mode === "badge") {
        const icon = Math.round(size * 0.56);
        const p = Math.max(2, Math.round((size - icon) / 2));
        const bg = forceColor ?? x.accent;
        const fg = luminance(bg) > 0.62 ? "111827" : "FFFFFF";
        return `<td style="padding:${endPadding(pad)};">${table(
          `<tr><td bgcolor="${bg}" style="background-color:${bg};border-radius:50%;padding:${p}px;"><a href="${esc(s.href)}" target="_blank" style="text-decoration:none;"><img src="${iconUrl(s.meta.icon, fg, 64)}" width="${icon}" height="${icon}" alt="${alt}" style="display:block;width:${icon}px;height:${icon}px;border:0;"></a></td></tr>`,
        )}</td>`;
      }
      const color = forceColor ?? (mode === "brand" ? s.meta.brand : mode === "accent" ? x.accent : x.text);
      return `<td style="padding:${endPadding(pad)};"><a href="${esc(s.href)}" target="_blank" style="text-decoration:none;"><img src="${iconUrl(s.meta.icon, color, 96)}" width="${size}" height="${size}" alt="${alt}" style="display:block;width:${size}px;height:${size}px;border:0;"></a></td>`;
    })
    .join("");
  return table(`<tr>${cells}</tr>`, { attrs: tableAlign(align) });
}

function button(x: Ctx, text: string, href: string, variant: "filled" | "outline"): string {
  const r = x.c.cta.radius;
  const py = Math.round(x.fs * 0.55);
  const px = Math.round(x.fs * 1.15);
  if (variant === "filled") {
    return `<td bgcolor="${x.accent}" style="background-color:${x.accent};border:1px solid ${x.accent};border-radius:${r}px;padding:${py}px ${px}px;">${link(href, esc(text), ts(x, { color: x.onAccent, bold: true }))}</td>`;
  }
  return `<td style="border:1px solid ${x.accent};border-radius:${r}px;padding:${py}px ${px}px;">${link(href, esc(text), ts(x, { color: x.accent, bold: true }))}</td>`;
}

/** CTA button + meeting booking button, side by side. */
function buttons(x: Ctx, align: Alignment = "left"): string {
  const { cta, meeting } = x.c;
  const cells: string[] = [];
  const ctaHref = safeLink(cta.url);
  if (cta.enabled && cta.text.trim() && ctaHref) cells.push(button(x, cta.text, ctaHref, cta.variant));
  const meetHref = safeLink(meeting.url);
  if (meeting.enabled && meeting.text.trim() && meetHref) {
    const variant = cells.length ? (cta.variant === "filled" ? "outline" : "filled") : cta.variant;
    if (cells.length) cells.push(`<td style="width:8px;font-size:0;line-height:0;">&nbsp;</td>`);
    cells.push(button(x, meeting.text, meetHref, variant));
  }
  if (!cells.length) return "";
  return table(`<tr>${cells.join("")}</tr>`, { attrs: tableAlign(align) });
}

function banner(x: Ctx): string {
  const b = x.c.banner;
  const src = safeImage(b.imageUrl);
  if (!b.enabled || !src) return "";
  const img = `<img src="${esc(src)}" width="${b.width}" alt="${esc(b.alt)}" style="display:block;width:${b.width}px;max-width:100%;height:auto;border:0;">`;
  const href = safeLink(b.linkUrl);
  return href ? `<a href="${esc(href)}" target="_blank" style="text-decoration:none;">${img}</a>` : img;
}

function disclaimer(x: Ctx): string {
  const dc = x.c.disclaimer;
  if (!dc.enabled || !dc.text.trim()) return "";
  const size = Math.max(10, x.fs - 3);
  const body = esc(dc.text.trim()).replace(/\r?\n/g, "<br>");
  return table(
    `<tr><td style="border-top:1px solid ${mix(x.muted, "#FFFFFF", 0.7)};padding:${x.gap}px 0 0 0;${ts(x, { size, color: x.muted })}">${body}</td></tr>`,
    { style: "max-width:520px;" },
  );
}

/** Contact + socials + buttons, the column most templates share. */
function infoColumn(x: Ctx, o: { align?: Alignment; identity?: IdentityOpts; contacts?: "stacked" | "inline" | "grid" } = {}): string {
  const align = o.align ?? "left";
  const contacts =
    o.contacts === "inline"
      ? contactsInline(x)
      : o.contacts === "grid"
        ? contactsGrid(x)
        : contactsStacked(x, undefined, align);
  return stack(
    x,
    [identity(x, { align, ...o.identity }), contacts, socials(x, align), buttons(x, align)],
    x.gap,
    align,
  );
}

/* -------------------------------------------------------------- templates */

type TemplateFn = (x: Ctx) => string;

const templates: Record<TemplateId, TemplateFn> = {
  /** Photo + logo | accent divider | details */
  classic: (x) => {
    const left = stack(x, [photo(x), logo(x, Math.min(x.s.logoWidth, Math.max(x.s.photoSize, 80)))], x.gap);
    const right = infoColumn(x);
    if (!left) return right;
    return table(
      `<tr><td valign="top" style="padding:${endPadding(x.colGap)};">${left}</td><td valign="top" style="border-${startSide()}:2px solid ${x.accent};padding:${startPadding(x.colGap)};">${right}</td></tr>`,
    );
  },

  /** Accent name, short accent rule, icon contacts */
  modern: (x) => {
    const head = identity(x, { nameColor: x.accent, nameSize: x.s.nameSize + 2 });
    const img = photo(x);
    const top = img
      ? table(`<tr><td valign="middle" style="padding:${endPadding(x.gap + 4)};">${img}</td><td valign="middle">${head}</td></tr>`)
      : head;
    const rule = table(`<tr><td bgcolor="${x.accent}" style="background-color:${x.accent};width:48px;height:3px;font-size:0;line-height:0;">&nbsp;</td></tr>`);
    return stack(x, [top, rule, contactsStacked(x), socials(x), buttons(x)], x.gap);
  },

  /** Typography only */
  minimal: (x) =>
    stack(
      x,
      [
        identity(x, { align: x.align, combined: true }),
        contactsRow(x),
        socials(x, x.align),
        buttons(x, x.align),
      ],
      x.gap,
      x.align,
    ),

  /** Logo first, rule, two-column contact grid */
  corporate: (x) => {
    const rule = table(
      `<tr><td style="border-top:2px solid ${x.accent};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr>`,
      { attrs: ` width="100%"`, style: "width:100%;" },
    );
    const head = stack(x, [logo(x), identity(x, { companyColor: x.accent })], x.gap);
    return table(
      `<tr><td>${head}</td></tr><tr><td style="padding:${x.gap}px 0 ${x.gap}px 0;">${rule}</td></tr><tr><td>${stack(x, [contactsGrid(x), socials(x), buttons(x)], x.gap)}</td></tr>`,
    );
  },

  /** Everything centered */
  centered: (x) =>
    stack(
      x,
      [
        photo(x),
        identity(x, { align: "center", companyColor: x.accent }),
        contactsRow(x),
        socials(x, "center"),
        buttons(x, "center"),
        logo(x, Math.min(x.s.logoWidth, 100)),
      ],
      x.gap,
      "center",
    ),

  /** Accent brand column + details */
  executive: (x) => {
    const mark = logo(x, Math.min(x.s.logoWidth, 110)) || photo(x, Math.min(x.s.photoSize, 80));
    const brand = stack(
      x,
      [
        mark,
        x.d.company.trim() && `<span style="${ts(x, { color: x.onAccent, bold: true })}">${esc(x.d.company)}</span>`,
        x.d.website.trim() &&
          link(safeLink(x.d.website), esc(displayUrl(x.d.website)), ts(x, { size: Math.max(10, x.fs - 1), color: x.onAccent })),
      ],
      x.lineGap + 4,
      "center",
    );
    const pad = x.gap + 6;
    return table(
      `<tr><td valign="middle" align="center" bgcolor="${x.accent}" style="background-color:${x.accent};padding:${pad}px;border-radius:${rtl() ? "0 8px 8px 0" : "8px 0 0 8px"};">${brand}</td><td valign="top" style="padding:${pad}px ${rtl() ? pad + 4 : pad}px ${pad}px ${rtl() ? pad : pad + 4}px;border:1px solid ${mix(x.accent, "#FFFFFF", 0.75)};border-${startSide()}:0;border-radius:${rtl() ? "8px 0 0 8px" : "0 8px 8px 0"};">${infoColumn(x, { identity: { showCompany: false } })}</td></tr>`,
    );
  },

  /** Bold accent bar on top, logo to the right */
  "accent-bar": (x) => {
    const img = photo(x, Math.min(x.s.photoSize, 72));
    const head = identity(x, { companyColor: x.accent });
    const left = img
      ? table(`<tr><td valign="middle" style="padding:${endPadding(x.gap + 2)};">${img}</td><td valign="middle">${head}</td></tr>`)
      : head;
    const lg = logo(x);
    return table(
      `<tr><td colspan="2" bgcolor="${x.accent}" style="background-color:${x.accent};height:5px;font-size:0;line-height:0;">&nbsp;</td></tr>` +
        `<tr><td valign="middle" style="padding:${x.gap + 4}px ${rtl() ? 0 : x.colGap}px 0 ${rtl() ? x.colGap : 0}px;">${left}</td><td valign="middle" align="${rtl() ? "left" : "right"}" style="padding:${x.gap + 4}px 0 0 0;">${lg}</td></tr>` +
        `<tr><td colspan="2" style="padding:${x.gap + 2}px 0 0 0;">${stack(x, [contactsRow(x), socials(x), buttons(x)], x.gap)}</td></tr>`,
    );
  },

  /** Tinted card */
  card: (x) => {
    const bg = mix(x.accent, "#FFFFFF", 0.93);
    const border = mix(x.accent, "#FFFFFF", 0.78);
    const img = photo(x);
    const inner = img
      ? table(`<tr><td valign="top" style="padding:${endPadding(x.colGap)};">${img}</td><td valign="top">${infoColumn(x, { identity: { companyColor: x.accent } })}</td></tr>`)
      : infoColumn(x, { identity: { companyColor: x.accent } });
    const p = x.gap + 8;
    return table(`<tr><td bgcolor="${bg}" style="background-color:${bg};border:1px solid ${border};border-radius:12px;padding:${p}px;">${inner}</td></tr>`);
  },

  /** Name left, contacts right */
  split: (x) => {
    const left = stack(x, [identity(x, { companyColor: x.accent }), buttons(x)], x.gap);
    const right = stack(x, [contactsStacked(x), socials(x)], x.gap);
    if (!right) return left;
    return table(
      `<tr><td valign="top" style="padding:${endPadding(x.colGap)};">${left}</td><td valign="top" style="border-${startSide()}:1px solid ${mix(x.muted, "#FFFFFF", 0.55)};padding:${startPadding(x.colGap)};">${right}</td></tr>`,
    );
  },

  /** Two lines for replies */
  compact: (x) => {
    const d = x.d;
    const parts = [
      d.fullName.trim() && `<span style="${ts(x, { bold: true, size: x.fs + 1 })}">${esc(d.fullName)}</span>`,
      d.jobTitle.trim() && `<span style="${ts(x, { color: x.muted })}">${esc(d.jobTitle)}</span>`,
      d.company.trim() && `<span style="${ts(x, { color: x.accent, bold: true })}">${esc(d.company)}</span>`,
    ].filter(Boolean);
    const line1 = parts.join(`<span style="${ts(x, { color: x.accent })}">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`);
    const sx = { ...x, s: { ...x.s, socialIconSize: Math.min(x.s.socialIconSize, 18) } };
    // No contact details, no row: an empty span left a blank line.
    const contacts = contactsInline({ ...x, fs: Math.max(10, x.fs - 1) });
    return stack(
      x,
      [line1, contacts && `<span style="${ts(x, { size: Math.max(10, x.fs - 1) })}">${contacts}</span>`, socials(sx, x.align), buttons(x, x.align)],
      x.lineGap + 3,
      x.align,
    );
  },
};

/* ----------------------------------------------------------------- public */

/** Generate the signature HTML fragment (what gets pasted into the email client). */
export function renderSignature(config: SignatureConfig, templateId: TemplateId = config.templateId): string {
  const x = createCtx(config);
  const core = (templates[templateId] ?? templates.classic)(x);
  const align = x.align;
  const extra = [banner(x), disclaimer(x)].filter(Boolean);
  const rows = [core, ...extra]
    .map(
      (block, i) =>
        `<tr><td${rtl() ? ` align="${align}"` : alignAttr(align)} style="padding:${i === 0 ? 0 : x.gap + 4}px 0 0 0;">${block}</td></tr>`,
    )
    .join("\n");
  const full = align !== "left" || rtl();
  const language = `lang="${esc(locale())}" dir="${rtl() ? "rtl" : "ltr"}"`;
  const credit = esc(t("Email signature generated with SignatureStudio")).replace(/--+/g, "—");
  return `<!-- ${credit} -->\n<table cellpadding="0" cellspacing="0" border="0" role="presentation" ${language}${full ? ` width="100%"` : ""} style="border-collapse:separate;border-spacing:0;${full ? "width:100%;" : ""}${ts(x)}">\n${rows}\n</table>`;
}

/** Plain-text version for clipboard fallbacks and text-only email clients. */
export function renderPlainText(config: SignatureConfig): string {
  const d = config.details;
  const lines: string[] = [];
  if (d.fullName.trim()) lines.push(d.pronouns.trim() ? `${d.fullName.trim()} (${d.pronouns.trim()})` : d.fullName.trim());
  const title = [d.jobTitle, d.department].map((s) => s.trim()).filter(Boolean).join(rtl() ? "، " : ", ");
  if (title) lines.push(title);
  if (d.company.trim()) lines.push(d.company.trim());
  const entry = (label: string, text: string) => `${label}${labelSuffix()} ${text}`;
  for (const item of contactItems(config)) {
    lines.push(entry(item.word, item.key === "whatsapp" ? item.href : item.text));
  }
  const s = socialLinks(config);
  if (s.length) lines.push(s.map((x) => entry(x.meta.short, x.href)).join(" | "));
  // As in the HTML version: a button without a label is left out.
  if (config.cta.enabled && config.cta.text.trim() && safeLink(config.cta.url)) lines.push(entry(config.cta.text.trim(), safeLink(config.cta.url)));
  if (config.meeting.enabled && config.meeting.text.trim() && safeLink(config.meeting.url)) lines.push(entry(config.meeting.text.trim(), safeLink(config.meeting.url)));
  if (config.disclaimer.enabled && config.disclaimer.text.trim()) lines.push("", config.disclaimer.text.trim());
  return `--\n${lines.join("\n")}`;
}

/** A full HTML document around the signature, used for the preview iframe and the download. */
export function renderDocument(signatureHtml: string, opts: { title?: string; background?: string; padding?: number } = {}): string {
  const bg = opts.background ?? "#FFFFFF";
  const pad = opts.padding ?? 0;
  return `<!DOCTYPE html>
<html lang="${esc(locale())}" dir="${rtl() ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title ?? t("Email signature"))}</title>
</head>
<body style="margin:0;padding:${pad}px;background-color:${bg};">
${signatureHtml}
</body>
</html>`;
}

/**
 * The building blocks of a signature, as mail programs want them. They know far less than browsers:
 *  - Only nested tables with role="presentation": no flexbox, no grid, no floats.
 *    border-collapse is "separate", because with "collapse" browsers ignore rounded corners on cells.
 *  - Every style is written on the element itself. No <style>, no classes, no scripts.
 *  - The align attribute instead of text-align: it moves words, pictures and tables in every program.
 *  - Every picture has a fixed width and border:0 and comes from a public address.
 *  - Everything a person wrote is escaped, every address is checked before it is used.
 *  - Short, because Gmail stops at 10,000 characters.
 */
import { mix, textOn } from "../colour";
import { displayUrl, esc, mailHref, mapHref, safeLink, telHref, whatsappHref } from "../links";
import { CONTACT_ICONS, type ContactKey, iconUrl, NETWORKS, socialHref, WHATSAPP_BRAND } from "../networks";
import type { Alignment, FieldPath } from "../types";
import { type Ctx, has, mark, part } from "./context";

interface TextOptions {
  size?: number;
  color?: string;
  bold?: boolean;
}

/** The typeface is repeated on every piece of text on purpose: Outlook does not hand it down into tables. */
export function textStyle(x: Ctx, { size = x.fs, color = x.text, bold }: TextOptions = {}): string {
  return `font-family:${x.font};font-size:${size}px;line-height:${Math.round(size * 1.4)}px;color:${color};${bold ? "font-weight:bold;" : ""}`;
}

export function table(rows: string, { style = "", attrs = "" }: { style?: string; attrs?: string } = {}): string {
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation"${attrs} style="border-collapse:separate;border-spacing:0;${style}">${rows}</table>`;
}

export const alignAttr = (align: Alignment): string => (align === "left" ? "" : ` align="${align}"`);
export const tableAlign = (align: Alignment): string => (align === "center" ? ' align="center"' : "");
/** Room after a column, on the side where the next one stands. */
export const endPadding = (x: Ctx, gap: number, bottom = 0): string => (x.rtl ? `0 0 ${bottom}px ${gap}px` : `0 ${gap}px ${bottom}px 0`);
export const startPadding = (x: Ctx, gap: number): string => (x.rtl ? `0 ${gap}px 0 0` : `0 0 0 ${gap}px`);
export const startSide = (x: Ctx): string => (x.rtl ? "right" : "left");
/** A cell that is only a colour. Outlook gives an empty one the height of a line of text. */
export const nothing = "font-size:0;line-height:0;";

/** Blocks below each other. Empty ones leave no gap behind. */
export function stack(blocks: readonly (string | false)[], gap: number, align: Alignment = "left"): string {
  const rows = blocks
    .filter((block): block is string => Boolean(block))
    .map((block, i) => `<tr><td${alignAttr(align)} style="padding:${i ? gap : 0}px 0 0 0;">${block}</td></tr>`);
  return rows.length ? table(rows.join(""), { attrs: tableAlign(align) }) : "";
}

/** A text of the person. */
export const said = (x: Ctx, path: FieldPath, text: string, style: string): string => `<span${mark(x, path)} style="${style}">${esc(text)}</span>`;

/** A linked text. On the pages of this app it leads nowhere, so a click can mean "write here". */
export function link(x: Ctx, href: string, text: string, style: string, path?: FieldPath): string {
  if (x.screen || !href) return `<span${mark(x, path)} style="${style}">${text}</span>`;
  return `<a href="${esc(href)}" target="_blank" style="${style}text-decoration:none;">${text}</a>`;
}

const linked = (x: Ctx, href: string, inner: string): string => (href && !x.screen ? `<a href="${esc(href)}" target="_blank" style="text-decoration:none;">${inner}</a>` : inner);

/* -------------------------------------------------------------- pictures */

export function photo(x: Ctx, size = x.s.photoSize): string {
  const src = x.picture("photo", x.d.photoUrl);
  if (!src) return "";
  const radius = x.s.photoShape === "circle" ? "50%" : x.s.photoShape === "rounded" ? `${Math.round(size * 0.16)}px` : "0";
  return `<img${part(x, "photo")} src="${esc(src)}" width="${size}" height="${size}" alt="${esc(x.d.fullName.trim() || x.words.photo)}" style="display:block;width:${size}px;height:${size}px;border:0;border-radius:${radius};">`;
}

export function logo(x: Ctx, width = x.s.logoWidth): string {
  const src = x.picture("logo", x.d.logoUrl);
  if (!src) return "";
  const img = `<img${part(x, "logo")} src="${esc(src)}" width="${width}" alt="${esc(x.d.company.trim() || x.words.logo)}" style="display:block;width:${width}px;max-width:${width}px;height:auto;border:0;">`;
  return linked(x, safeLink(x.d.logoLinkUrl) || safeLink(x.d.website), img);
}

export const bannerEnded = (x: Pick<Ctx, "c" | "today">): boolean => Boolean(x.c.banner.until) && x.today > x.c.banner.until;

export function banner(x: Ctx): string {
  const b = x.c.banner;
  const src = b.enabled && !bannerEnded(x) ? x.picture("banner", b.imageUrl) : "";
  if (!src) return "";
  const img = `<img${part(x, "banner")} src="${esc(src)}" width="${b.width}" alt="${esc(b.alt.trim())}" style="display:block;width:${b.width}px;max-width:100%;height:auto;border:0;">`;
  return linked(x, safeLink(b.linkUrl), img);
}

/* --------------------------------------------------------------- the name */

interface IdentityOptions {
  align?: Alignment;
  nameColor?: string;
  companyColor?: string;
  showCompany?: boolean;
  nameSize?: number;
  /** "Title at Company" on one line. */
  combined?: boolean;
}

export function name(x: Ctx, size = x.s.nameSize, color = x.text): string {
  const { d } = x;
  const quiet = textStyle(x, { size: Math.max(10, x.fs - 1), color: x.muted });
  const pronouns = has(x, "details.pronouns") && d.pronouns.trim() ? `<span style="${quiet}">&nbsp;(${x.screen ? `<span${mark(x, "details.pronouns")}>${esc(d.pronouns.trim())}</span>` : esc(d.pronouns.trim())})</span>` : "";
  return (has(x, "details.fullName") ? said(x, "details.fullName", d.fullName.trim(), textStyle(x, { size, color, bold: true })) : "") + pronouns;
}

function titles(x: Ctx, separator: string): string {
  return (["details.jobTitle", "details.department"] as const)
    .filter((path) => has(x, path))
    .map((path) => {
      const text = (path === "details.jobTitle" ? x.d.jobTitle : x.d.department).trim();
      return x.screen ? `<span${mark(x, path)}>${esc(text)}</span>` : esc(text);
    })
    .join(separator);
}

export function identity(x: Ctx, o: IdentityOptions = {}): string {
  const company = o.showCompany !== false && has(x, "details.company") ? said(x, "details.company", x.d.company.trim(), textStyle(x, { color: o.companyColor ?? x.text, bold: true })) : "";
  const quiet = textStyle(x, { color: x.muted });
  const who = name(x, o.nameSize, o.nameColor);
  if (o.combined) {
    const line = [titles(x, x.rtl ? "، " : ", "), company].filter(Boolean).join(`<span style="color:${x.muted};"> ${esc(x.words.at)} </span>`);
    return stack([who, line && `<span style="${quiet}">${line}</span>`], x.lineGap, o.align);
  }
  const title = titles(x, `<span style="color:${x.accent};">&nbsp;|&nbsp;</span>`);
  return stack([who, title && `<span style="${quiet}">${title}</span>`, company], x.lineGap, o.align);
}

/* --------------------------------------------------------- ways to reach */

export interface ContactItem {
  key: ContactKey;
  path: FieldPath;
  word: string;
  letter: string;
  text: string;
  href: string;
}

export function contactItems(x: Ctx): ContactItem[] {
  const { d, words } = x;
  const web = safeLink(d.website);
  const chat = x.c.whatsapp;
  const chatHref = chat.enabled ? whatsappHref(chat.number, chat.message) : "";
  const of = (key: Exclude<ContactKey, "whatsapp">, text: string, href: string): ContactItem | false =>
    has(x, `details.${key}`) && (key !== "website" || web !== "" || x.keep.has("details.website")) && { key, path: `details.${key}`, word: words[key][0], letter: words[key][1], text, href };
  return [
    of("phone", d.phone.trim(), telHref(d.phone)),
    of("mobile", d.mobile.trim(), telHref(d.mobile)),
    of("email", d.email.trim(), mailHref(d.email)),
    of("website", displayUrl(d.website), web),
    chatHref !== "" && { key: "whatsapp" as const, path: "whatsapp.label" as const, word: "WhatsApp", letter: `WA${x.colon}`, text: chat.label.trim() || chat.number.trim(), href: chatHref },
    of("address", d.address.trim(), mapHref(d.address)),
  ].filter((item): item is ContactItem => item !== false);
}

function contactIcon(x: Ctx, item: ContactItem, inline: boolean): string {
  const size = Math.round(x.fs * 1.08);
  const color = item.key === "whatsapp" ? WHATSAPP_BRAND : x.accent;
  return `<img src="${iconUrl(CONTACT_ICONS[item.key], color, 64)}" width="${size}" height="${size}" alt="${esc(item.word)}" style="${inline ? "display:inline-block;vertical-align:middle;" : "display:block;"}width:${size}px;height:${size}px;border:0;">`;
}

function contactLabel(x: Ctx, item: ContactItem): string {
  const mode = x.s.contactLabelStyle;
  if (mode === "letter") return `<span style="${textStyle(x, { color: x.accent, bold: true })}">${esc(item.letter)}</span>&nbsp;`;
  if (mode === "word") return `<span style="${textStyle(x, { color: x.muted })}">${esc(item.word)}${x.colon}</span>&nbsp;`;
  return "";
}

export function contactLink(x: Ctx, item: ContactItem, color = x.text): string {
  // Numbers and addresses read from the left, also inside a text that reads from the right.
  const isolate = x.rtl && item.key !== "address" && item.key !== "whatsapp";
  return link(x, item.href, isolate && !x.screen ? `<span dir="ltr">${esc(item.text)}</span>` : esc(item.text), textStyle(x, { color }) + (isolate && x.screen ? "direction:ltr;unicode-bidi:isolate;" : ""), item.path);
}

/** One line for each way to reach the person. */
export function contactsStacked(x: Ctx, items = contactItems(x), align: Alignment = "left"): string {
  if (!items.length) return "";
  const icons = x.s.contactLabelStyle === "icon";
  const rows = items.map((item, i) => {
    const below = i === items.length - 1 ? 0 : x.lineGap + 1;
    const said = `${icons ? "" : contactLabel(x, item)}${contactLink(x, item)}`;
    if (!icons) return `<tr><td${alignAttr(align)} style="padding:0 0 ${below}px 0;">${said}</td></tr>`;
    return `<tr><td valign="middle" style="padding:${endPadding(x, 8, below)};width:${Math.round(x.fs * 1.08)}px;">${contactIcon(x, item, false)}</td><td valign="middle"${alignAttr(align)} style="padding:0 0 ${below}px 0;">${said}</td></tr>`;
  });
  return table(rows.join(""), { attrs: tableAlign(align) });
}

/** Everything on one line that wraps, with a rule in the colour of the signature between. */
export function contactsRow(x: Ctx): string {
  const items = contactItems(x);
  if (!items.length) return "";
  const rule = `<span style="${textStyle(x, { color: x.accent })}">&nbsp;&nbsp;|&nbsp; </span>`;
  const icons = x.s.contactLabelStyle === "icon";
  return `<span style="${textStyle(x)}">${items.map((item) => `${icons ? `${contactIcon(x, item, true)}&nbsp;` : contactLabel(x, item)}${contactLink(x, item)}`).join(rule)}</span>`;
}

/** Two columns, the address below them. */
export function contactsGrid(x: Ctx): string {
  const items = contactItems(x);
  if (items.length < 3) return contactsStacked(x, items);
  const address = items.filter((item) => item.key === "address");
  const rest = items.filter((item) => item.key !== "address");
  const half = Math.ceil(rest.length / 2);
  const grid = table(`<tr><td valign="top" style="padding:${endPadding(x, x.colGap)};">${contactsStacked(x, rest.slice(0, half))}</td><td valign="top">${contactsStacked(x, rest.slice(half))}</td></tr>`);
  return stack([grid, contactsStacked(x, address)], x.lineGap + 1);
}

/* ---------------------------------------------------------------- networks */

export const socialLinks = (x: Pick<Ctx, "c">) =>
  x.c.socials.flatMap((one) => {
    const href = one.enabled ? socialHref(one.network, one.url) : "";
    return href ? [{ network: one.network, href, meta: NETWORKS[one.network] }] : [];
  });

export function socials(x: Ctx, align: Alignment = "left", most = x.s.socialIconSize): string {
  const list = socialLinks(x);
  if (!list.length) return "";
  const mode = x.s.socialIconStyle;
  if (mode === "text") {
    return `<span${part(x, "socials")}>${list.map((one) => link(x, one.href, esc(one.meta.short), textStyle(x, { color: x.accent, bold: true }))).join("&nbsp;&nbsp; ")}</span>`;
  }
  const size = Math.min(most, x.s.socialIconSize);
  const space = Math.max(4, Math.round(size * 0.35));
  const cells = list.map((one, i) => {
    const after = i === list.length - 1 ? 0 : space;
    const picture = (colour: string, wide: number, from: number) =>
      linked(x, one.href, `<img src="${iconUrl(one.meta.icon, colour, from)}" width="${wide}" height="${wide}" alt="${esc(one.meta.label)}" style="display:block;width:${wide}px;height:${wide}px;border:0;">`);
    if (mode !== "badge") return `<td style="padding:${endPadding(x, after)};">${picture(mode === "brand" ? one.meta.brand : mode === "accent" ? x.accent : x.text, size, 96)}</td>`;
    const inner = Math.round(size * 0.56);
    const badge = `<td bgcolor="${x.accent}" style="background-color:${x.accent};border-radius:50%;padding:${Math.max(2, Math.round((size - inner) / 2))}px;">${picture(textOn(x.accent), inner, 64)}</td>`;
    return `<td style="padding:${endPadding(x, after)};">${table(`<tr>${badge}</tr>`)}</td>`;
  });
  return table(`<tr>${cells.join("")}</tr>`, { attrs: tableAlign(align) + part(x, "socials") });
}

/* ----------------------------------------------------------------- buttons */

/** A table cell with a colour is the only button that every program draws. */
function button(x: Ctx, path: "cta.text" | "meeting.text", text: string, href: string, variant: "filled" | "outline"): string {
  const padding = `padding:${Math.round(x.fs * 0.55)}px ${Math.round(x.fs * 1.15)}px;`;
  const edge = `border:1px solid ${x.accent};border-radius:${x.c.cta.radius}px;${padding}`;
  const label = (color: string) => link(x, href, esc(text), textStyle(x, { color, bold: true }), path);
  return variant === "filled"
    ? `<td${part(x, "button")} bgcolor="${x.accent}" style="background-color:${x.accent};${edge}">${label(x.onAccent)}</td>`
    : `<td${part(x, "button")} style="${edge}">${label(x.accent)}</td>`;
}

export function buttons(x: Ctx, align: Alignment = "left"): string {
  const { cta, meeting } = x.c;
  const [first, second] = [
    { path: "cta.text", ...cta, href: safeLink(cta.url) } as const,
    { path: "meeting.text", ...meeting, href: safeLink(meeting.url) } as const,
  ].map((one) => (one.enabled && one.href && one.text.trim() ? one : null));
  // Side by side, one is filled and one is an outline, so it is clear which comes first.
  const other = cta.variant === "filled" ? "outline" : "filled";
  const cells = [first && button(x, first.path, first.text.trim(), first.href, cta.variant), second && button(x, second.path, second.text.trim(), second.href, first ? other : cta.variant)].filter(Boolean);
  return cells.length ? table(`<tr>${cells.join(`<td style="width:8px;${nothing}">&nbsp;</td>`)}</tr>`, { attrs: tableAlign(align) }) : "";
}

export function disclaimer(x: Ctx): string {
  const { enabled, text } = x.c.disclaimer;
  if (!enabled || !text.trim()) return "";
  const style = textStyle(x, { size: Math.max(10, x.fs - 3), color: x.muted });
  return table(`<tr><td${mark(x, "disclaimer.text")} style="border-top:1px solid ${mix(x.muted, "#FFFFFF", 0.7)};padding:${x.gap}px 0 0 0;${style}">${esc(text.trim()).replace(/\r?\n/g, "<br>")}</td></tr>`, { style: "max-width:520px;" });
}

/** Name, ways to reach, networks and buttons: the column most layouts share. */
export function infoColumn(x: Ctx, o: IdentityOptions = {}): string {
  const align = o.align ?? "left";
  return stack([identity(x, { align, ...o }), contactsStacked(x, undefined, align), socials(x, align), buttons(x, align)], x.gap, align);
}

/**
 * The building blocks of a signature, as mail programs want them. They know far less than browsers:
 *  - Only nested tables with role="presentation": no flexbox, no grid, no floats.
 *    border-collapse is "separate", because with "collapse" browsers ignore rounded corners on cells.
 *  - Every style is written on the element itself. No <style>, no classes, no scripts.
 *  - A line of words is a cell, and its whole type stands on that cell. Word, which draws letters for
 *    Outlook, hands no typeface down from table to table and gives lines a height only on cells.
 *  - The align attribute instead of text-align: it moves words, pictures and tables in every program.
 *  - Every picture has a fixed width and no border, both as attributes too, and comes from a public address.
 *  - Everything a person wrote is escaped, every address is checked before it is used.
 *  - Short, because Gmail stops at 10,000 characters.
 */
import { mix, textOn } from "../colour";
import { displayUrl, esc, mailHref, mapHref, safeLink, telHref, whatsappHref } from "../links";
import { CONTACT_ICONS, type ContactKey, iconUrl, NETWORKS, socialHref, WHATSAPP_BRAND } from "../networks";
import type { FieldPath } from "../types";
import { type Ctx, has, mark, part } from "./context";

interface TextOptions {
  size?: number;
  color?: string;
  bold?: boolean;
}

/** The whole type of a cell with words. */
export function textStyle(x: Ctx, { size = x.fs, color = x.text, bold }: TextOptions = {}): string {
  return `font-family:${x.font};font-size:${size}px;line-height:${Math.round(size * 1.4)}px;color:${color};${bold ? "font-weight:bold;" : ""}`;
}

/** What differs inside a cell. */
const tint = (color: string, bold = false): string => `color:${color};${bold ? "font-weight:bold;" : ""}`;

/** Words with the type of their cell. */
export interface Line {
  words: string;
  style: string;
}

export function table(rows: string, { style = "", attrs = "" }: { style?: string; attrs?: string } = {}): string {
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation"${attrs} style="border-collapse:separate;border-spacing:0;${style}">${rows}</table>`;
}

/** A side, or "" for the one where the lines begin anyway. */
type Side = Ctx["align"];
export const alignAttr = (align: Side): string => (align ? ` align="${align}"` : "");
export const tableAlign = (align: Side): string => (align === "center" ? ' align="center"' : "");
const px = (n: number): string => (n ? `${n}px` : "0");
/** Room above a cell. */
export const above = (gap: number): string => `padding:${gap ? `${gap}px 0 0 0` : "0"};`;
/** Room after a column, on the side where the next one stands. */
export const endPadding = (x: Ctx, gap: number, bottom = 0): string => (x.rtl ? `0 0 ${px(bottom)} ${px(gap)}` : `0 ${px(gap)} ${px(bottom)} 0`);
export const startPadding = (x: Ctx, gap: number): string => (x.rtl ? `0 ${gap}px 0 0` : `0 0 0 ${gap}px`);
export const startSide = (x: Ctx): string => (x.rtl ? "right" : "left");
/** A cell that is only a colour. Outlook gives an empty one the height of a line of text. */
export const nothing = "font-size:0;line-height:0;";

/** Lines, pictures and tables below each other. Empty ones leave no gap behind. */
export function stack(blocks: readonly (string | Line | false)[], gap: number, align: Side = ""): string {
  const rows = blocks.filter(Boolean).map((block, i) => {
    const { words, style } = typeof block === "object" ? block : { words: block, style: "" };
    return `<tr><td${alignAttr(align)} style="${above(i && gap)}${style}">${words}</td></tr>`;
  });
  return rows.length ? table(rows.join(""), { attrs: tableAlign(align) }) : "";
}

/** A text of the person. */
export function said(x: Ctx, path: FieldPath, text: string, style = ""): string {
  const attrs = mark(x, path) + (style && ` style="${style}"`);
  return attrs ? `<span${attrs}>${esc(text)}</span>` : esc(text);
}

/** A linked text. On the pages of this app it leads nowhere, so a click can mean "write here". */
export function link(x: Ctx, href: string, text: string, color: string, path?: FieldPath, more = ""): string {
  if (x.screen || !href) return `<span${mark(x, path)} style="${tint(color)}${more}">${text}</span>`;
  return `<a href="${esc(href)}" target="_blank" style="${tint(color)}text-decoration:none;${more}">${text}</a>`;
}

/** For words with a space or a hyphen in them that belong on one line: "E-Mail:", "+44 20 7946 0118". */
const whole = (text: string): string => (/[\s-]/.test(text) ? "white-space:nowrap;" : "");

const linked = (x: Ctx, href: string, inner: string): string => (href && !x.screen ? `<a href="${esc(href)}" target="_blank" style="text-decoration:none;">${inner}</a>` : inner);

/* -------------------------------------------------------------- pictures */

export function photo(x: Ctx, size = x.s.photoSize): string {
  const src = x.picture("photo", x.d.photoUrl);
  if (!src) return "";
  const radius = x.s.photoShape === "circle" ? "50%" : x.s.photoShape === "rounded" ? `${Math.round(size * 0.16)}px` : "0";
  return `<img${part(x, "photo")} src="${esc(src)}" width="${size}" height="${size}" alt="${esc(x.d.fullName.trim() || x.words.photo)}" border="0" style="display:block;width:${size}px;height:${size}px;border:0;border-radius:${radius};">`;
}

export function logo(x: Ctx, width = x.s.logoWidth): string {
  const src = x.picture("logo", x.d.logoUrl);
  if (!src) return "";
  const img = `<img${part(x, "logo")} src="${esc(src)}" width="${width}" alt="${esc(x.d.company.trim() || x.words.logo)}" border="0" style="display:block;width:${width}px;max-width:${width}px;height:auto;border:0;">`;
  return linked(x, safeLink(x.d.logoLinkUrl) || safeLink(x.d.website), img);
}

export const bannerEnded = (x: Pick<Ctx, "c" | "today">): boolean => Boolean(x.c.banner.until) && x.today > x.c.banner.until;

export function banner(x: Ctx): string {
  const b = x.c.banner;
  const src = b.enabled && !bannerEnded(x) ? x.picture("banner", b.imageUrl) : "";
  if (!src) return "";
  const img = `<img${part(x, "banner")} src="${esc(src)}" width="${b.width}" alt="${esc(b.alt.trim())}" border="0" style="display:block;width:${b.width}px;max-width:100%;height:auto;border:0;">`;
  return linked(x, safeLink(b.linkUrl), img);
}

/* --------------------------------------------------------------- the name */

interface IdentityOptions {
  align?: Side;
  nameColor?: string;
  companyColor?: string;
  showCompany?: boolean;
  nameSize?: number;
  /** "Title at Company" on one line. */
  combined?: boolean;
}

function nameLine(x: Ctx, size = x.s.nameSize, color = x.text): Line | false {
  const { d } = x;
  const small = Math.max(10, x.fs - 1);
  const who = has(x, "details.fullName") && said(x, "details.fullName", d.fullName.trim());
  const pronouns = d.pronouns.trim() ? `(${said(x, "details.pronouns", d.pronouns.trim())})` : "";
  if (!who) return pronouns !== "" && { words: pronouns, style: textStyle(x, { size: small, color: x.muted }) };
  return { words: who + (pronouns ? `<span style="font-size:${small}px;color:${x.muted};font-weight:normal;">&nbsp;${pronouns}</span>` : ""), style: textStyle(x, { size, color, bold: true }) };
}

function titles(x: Ctx, separator: string): string {
  return (["details.jobTitle", "details.department"] as const)
    .filter((path) => has(x, path))
    .map((path) => said(x, path, (path === "details.jobTitle" ? x.d.jobTitle : x.d.department).trim()))
    .join(separator);
}

export function identity(x: Ctx, o: IdentityOptions = {}): string {
  const color = o.companyColor ?? x.text;
  const company = (style?: string) => (o.showCompany !== false && has(x, "details.company") ? said(x, "details.company", x.d.company.trim(), style) : "");
  const who = nameLine(x, o.nameSize, o.nameColor);
  const quiet = (words: string) => words !== "" && { words, style: textStyle(x, { color: x.muted }) };
  if (o.combined) return stack([who, quiet([titles(x, x.rtl ? "، " : ", "), company(tint(color, true))].filter(Boolean).join(` ${esc(x.words.at)} `))], x.lineGap, o.align);
  const firm = company();
  return stack([who, quiet(titles(x, `<span style="${tint(x.accent)}">&nbsp;|&nbsp;</span>`)), firm !== "" && { words: firm, style: textStyle(x, { color, bold: true }) }], x.lineGap, o.align);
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
  return `<img src="${iconUrl(CONTACT_ICONS[item.key], color, 64)}" width="${size}" height="${size}" alt="${esc(item.word)}" border="0" style="${inline ? "display:inline-block;vertical-align:middle;" : "display:block;"}width:${size}px;height:${size}px;border:0;">`;
}

function contactLabel(x: Ctx, item: ContactItem): string {
  const mode = x.s.contactLabelStyle;
  if (mode === "letter") return `<span style="${tint(x.accent, true)}${whole(item.letter)}">${esc(item.letter)}</span>&nbsp;`;
  if (mode === "word") return `<span style="${tint(x.muted)}${whole(item.word)}">${esc(item.word)}${x.colon}</span>&nbsp;`;
  return "";
}

function contactLink(x: Ctx, item: ContactItem): string {
  // Numbers and addresses read from the left, also inside a text that reads from the right.
  const isolate = x.rtl && item.key !== "address" && item.key !== "whatsapp";
  const number = (item.key === "phone" || item.key === "mobile") && item.text.length <= 24;
  return link(x, item.href, isolate && !x.screen ? `<span dir="ltr">${esc(item.text)}</span>` : esc(item.text), x.text, item.path, (number ? whole(item.text) : "") + (isolate && x.screen ? "direction:ltr;unicode-bidi:isolate;" : ""));
}

/** One line for each way to reach the person. */
export function contactsStacked(x: Ctx, items = contactItems(x), align: Side = ""): string {
  if (!items.length) return "";
  const icons = x.s.contactLabelStyle === "icon";
  const rows = items.map((item, i) => {
    const below = i === items.length - 1 ? 0 : x.lineGap + 1;
    const style = `padding:${below ? `0 0 ${below}px 0` : "0"};${textStyle(x)}`;
    if (!icons) return `<tr><td${alignAttr(align)} style="${style}">${contactLabel(x, item)}${contactLink(x, item)}</td></tr>`;
    return `<tr><td valign="middle" style="padding:${endPadding(x, 8, below)};width:${Math.round(x.fs * 1.08)}px;">${contactIcon(x, item, false)}</td><td valign="middle"${alignAttr(align)} style="${style}">${contactLink(x, item)}</td></tr>`;
  });
  return table(rows.join(""), { attrs: tableAlign(align) });
}

/** Everything on one line that wraps, with a rule in the colour of the signature between. */
export function contactsRow(x: Ctx): Line | false {
  const items = contactItems(x);
  const icons = x.s.contactLabelStyle === "icon";
  return items.length > 0 && { words: items.map((item) => `${icons ? `${contactIcon(x, item, true)}&nbsp;` : contactLabel(x, item)}${contactLink(x, item)}`).join(ruleIn(x)), style: textStyle(x) };
}

/** Between things that stand in one line. */
const ruleIn = (x: Ctx): string => `<span style="${tint(x.accent)}">&nbsp;&nbsp;|&nbsp; </span>`;

/** Name, title and company in one line. */
export function identityRow(x: Ctx): Line | false {
  const { d } = x;
  const words = [
    has(x, "details.fullName") && said(x, "details.fullName", d.fullName.trim(), `font-size:${x.fs + 1}px;font-weight:bold;`),
    has(x, "details.jobTitle") && said(x, "details.jobTitle", d.jobTitle.trim(), tint(x.muted)),
    has(x, "details.company") && said(x, "details.company", d.company.trim(), tint(x.accent, true)),
  ].filter(Boolean);
  return words.length > 0 && { words: words.join(ruleIn(x)), style: textStyle(x) };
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

export function socials(x: Ctx, align: Side = "", most = x.s.socialIconSize): string | Line {
  const list = socialLinks(x);
  if (!list.length) return "";
  const mode = x.s.socialIconStyle;
  if (mode === "text") {
    const words = list.map((one) => link(x, one.href, esc(one.meta.short), x.accent)).join("&nbsp;&nbsp; ");
    return { words: x.screen ? `<span${part(x, "socials")}>${words}</span>` : words, style: textStyle(x, { color: x.accent, bold: true }) };
  }
  const size = Math.min(most, x.s.socialIconSize);
  const space = Math.max(4, Math.round(size * 0.35));
  const cells = list.map((one, i) => {
    const after = i === list.length - 1 ? 0 : space;
    const picture = (colour: string, wide: number, from: number) =>
      linked(x, one.href, `<img src="${iconUrl(one.meta.icon, colour, from)}" width="${wide}" height="${wide}" alt="${esc(one.meta.label)}" border="0" style="display:block;width:${wide}px;height:${wide}px;border:0;">`);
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
  const filled = variant === "filled";
  const color = filled ? x.onAccent : x.accent;
  const edge = `border:1px solid ${x.accent};border-radius:${x.c.cta.radius}px;padding:${Math.round(x.fs * 0.55)}px ${Math.round(x.fs * 1.15)}px;`;
  return `<td${part(x, "button")}${filled ? ` bgcolor="${x.accent}"` : ""} style="${filled ? `background-color:${x.accent};` : ""}${edge}${textStyle(x, { color, bold: true })}">${link(x, href, esc(text), color, path)}</td>`;
}

export function buttons(x: Ctx, align: Side = ""): string {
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
  return table(`<tr><td${mark(x, "disclaimer.text")} style="border-top:1px solid ${mix(x.muted, "#FFFFFF", 0.7)};${above(x.gap)}${style}">${esc(text.trim()).replace(/\r?\n/g, "<br>")}</td></tr>`, { style: "max-width:520px;" });
}

/** Name, ways to reach, networks and buttons: the column most layouts share. */
export function infoColumn(x: Ctx, o: IdentityOptions = {}): string {
  const align = o.align ?? "";
  return stack([identity(x, { align, ...o }), contactsStacked(x, undefined, align), socials(x, align), buttons(x, align)], x.gap, align);
}

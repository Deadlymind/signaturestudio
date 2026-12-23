// Ten arrangements of the same blocks.
import { mix } from "../colour";
import { displayUrl, esc, safeLink } from "../links";
import type { TemplateId } from "../types";
import * as b from "./blocks";
import { type Ctx, has, part } from "./context";

/** A picture beside the name, or the name alone. */
const beside = (x: Ctx, picture: string, words: string, gap: number, valign: "middle" | "top" = "middle"): string =>
  picture ? b.table(`<tr><td valign="${valign}" style="padding:${b.endPadding(x, gap)};">${picture}</td><td valign="${valign}">${words}</td></tr>`) : words;

/** A short line. Its size stands there twice, because Word, which draws letters for Outlook, trusts the attributes. */
const bar = (x: Ctx, width: number, height: number): string =>
  `<td${part(x, "rule")} width="${width}" height="${height}" bgcolor="${x.accent}" style="background-color:${x.accent};width:${width}px;height:${height}px;${b.nothing}">&nbsp;</td>`;

export const LAYOUT: Record<TemplateId, (x: Ctx) => string> = {
  classic: (x) => {
    const left = b.stack([b.photo(x), b.logo(x, Math.min(x.s.logoWidth, Math.max(x.s.photoSize, 80)))], x.gap);
    const right = b.infoColumn(x);
    if (!left) return right;
    return b.table(
      `<tr><td valign="top" style="padding:${b.endPadding(x, x.colGap)};">${left}</td><td valign="top"${part(x, "divider")} style="border-${b.startSide(x)}:2px solid ${x.accent};padding:${b.startPadding(x, x.colGap)};">${right}</td></tr>`,
    );
  },

  modern: (x) =>
    b.stack(
      [
        beside(x, b.photo(x), b.identity(x, { nameColor: x.accent, nameSize: x.s.nameSize + 2 }), x.gap + 4),
        b.table(`<tr>${bar(x, 48, 3)}</tr>`),
        b.contactsStacked(x),
        b.socials(x),
        b.buttons(x),
      ],
      x.gap,
    ),

  minimal: (x) => b.stack([b.identity(x, { align: x.align, combined: true }), b.contactsRow(x), b.socials(x, x.align), b.buttons(x, x.align)], x.gap, x.align),

  corporate: (x) => {
    const rule = b.table(`<tr><td${part(x, "rule")} style="border-top:2px solid ${x.accent};${b.nothing}height:1px;">&nbsp;</td></tr>`, { attrs: ' width="100%"', style: "width:100%;" });
    const head = b.stack([b.logo(x), b.identity(x, { companyColor: x.accent })], x.gap);
    // The table takes its width from the widest row, so the rule is as long as the words.
    return b.stack([head, rule, b.contactsGrid(x), b.socials(x), b.buttons(x)], x.gap);
  },

  centered: (x) =>
    b.stack(
      [b.photo(x), b.identity(x, { align: "center", companyColor: x.accent }), b.contactsRow(x), b.socials(x, "center"), b.buttons(x, "center"), b.logo(x, Math.min(x.s.logoWidth, 100))],
      x.gap,
      "center",
    ),

  executive: (x) => {
    const web = safeLink(x.d.website);
    const column = b.stack(
      [
        b.logo(x, Math.min(x.s.logoWidth, 110)) || b.photo(x, Math.min(x.s.photoSize, 80)),
        has(x, "details.company") && b.said(x, "details.company", x.d.company.trim(), b.textStyle(x, { color: x.onAccent, bold: true })),
        // An address that leads nowhere is left out here as it is in the list.
        web !== "" && b.link(x, web, esc(displayUrl(x.d.website)), b.textStyle(x, { size: Math.max(10, x.fs - 1), color: x.onAccent })),
      ],
      x.lineGap + 4,
      "center",
    );
    const pad = x.gap + 6;
    const [near, far] = x.rtl ? ["0 8px 8px 0", "8px 0 0 8px"] : ["8px 0 0 8px", "0 8px 8px 0"];
    const info = b.infoColumn(x, { showCompany: false });
    if (!column) return info;
    return b.table(
      `<tr><td valign="middle" align="center" bgcolor="${x.accent}" style="background-color:${x.accent};padding:${pad}px;border-radius:${near};">${column}</td><td valign="top" style="padding:${pad}px ${pad + (x.rtl ? 4 : 0)}px ${pad}px ${pad + (x.rtl ? 0 : 4)}px;border:1px solid ${mix(x.accent, "#FFFFFF", 0.75)};border-${b.startSide(x)}:0;border-radius:${far};">${info}</td></tr>`,
    );
  },

  "accent-bar": (x) => {
    const head = beside(x, b.photo(x, Math.min(x.s.photoSize, 72)), b.identity(x, { companyColor: x.accent }), x.gap + 2);
    const mark = b.logo(x);
    const below = b.stack([b.contactsRow(x), b.socials(x), b.buttons(x)], x.gap);
    return b.table(
      `<tr><td colspan="2"${part(x, "rule")} height="5" bgcolor="${x.accent}" style="background-color:${x.accent};height:5px;${b.nothing}">&nbsp;</td></tr>` +
        (mark
          ? `<tr><td valign="middle" style="padding:${x.gap + 4}px ${x.rtl ? 0 : x.colGap}px 0 ${x.rtl ? x.colGap : 0}px;">${head}</td><td valign="middle" align="${x.rtl ? "left" : "right"}" style="padding:${x.gap + 4}px 0 0 0;">${mark}</td></tr>`
          : `<tr><td colspan="2" style="padding:${x.gap + 4}px 0 0 0;">${head}</td></tr>`) +
        (below ? `<tr><td colspan="2" style="padding:${x.gap + 2}px 0 0 0;">${below}</td></tr>` : ""),
    );
  },

  card: (x) => {
    const ground = mix(x.accent, "#FFFFFF", 0.93);
    const inner = beside(x, b.photo(x), b.infoColumn(x, { companyColor: x.accent }), x.colGap, "top");
    return b.table(
      `<tr><td${part(x, "card")} bgcolor="${ground}" style="background-color:${ground};border:1px solid ${mix(x.accent, "#FFFFFF", 0.78)};border-radius:12px;padding:${x.gap + 8}px;">${inner}</td></tr>`,
    );
  },

  split: (x) => {
    const left = b.stack([b.identity(x, { companyColor: x.accent }), b.buttons(x)], x.gap);
    const right = b.stack([b.contactsStacked(x), b.socials(x)], x.gap);
    if (!left || !right) return left || right;
    return b.table(
      `<tr><td valign="top" style="padding:${b.endPadding(x, x.colGap)};">${left}</td><td valign="top"${part(x, "divider")} style="border-${b.startSide(x)}:1px solid ${mix(x.muted, "#FFFFFF", 0.55)};padding:${b.startPadding(x, x.colGap)};">${right}</td></tr>`,
    );
  },

  compact: (x) => {
    const rule = `<span style="${b.textStyle(x, { color: x.accent })}">&nbsp;&nbsp;|&nbsp; </span>`;
    const line = [
      has(x, "details.fullName") && b.said(x, "details.fullName", x.d.fullName.trim(), b.textStyle(x, { bold: true, size: x.fs + 1 })),
      has(x, "details.jobTitle") && b.said(x, "details.jobTitle", x.d.jobTitle.trim(), b.textStyle(x, { color: x.muted })),
      has(x, "details.company") && b.said(x, "details.company", x.d.company.trim(), b.textStyle(x, { color: x.accent, bold: true })),
    ].filter(Boolean);
    const small = { ...x, fs: Math.max(10, x.fs - 1) };
    return b.stack([line.join(rule), b.contactsRow(small), b.socials(x, x.align, 18), b.buttons(x, x.align)], x.lineGap + 3, x.align);
  },
};

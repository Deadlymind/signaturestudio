import { esc, safeLink } from "../links";
import type { SignatureConfig } from "../types";
import { alignAttr, banner, contactItems, disclaimer, socialLinks, textStyle } from "./blocks";
import { contextOf, type RenderOptions } from "./context";
import { LAYOUT } from "./layouts";

export { today, type RenderOptions } from "./context";

/** The signature as HTML: exactly what is pasted into a mail program. */
export function renderSignature(config: SignatureConfig, options: RenderOptions = {}): string {
  const x = contextOf(config, options);
  const core = LAYOUT[options.layout ?? config.templateId](x);
  // A bar or a card around nothing is no signature.
  const says = x.keep.size > 0 || /<img/.test(core) || core.replace(/<[^>]*>|&nbsp;/g, "").trim() !== "";
  const rows = [says && core, banner(x), disclaimer(x)]
    .filter(Boolean)
    .map((block, i) => `<tr><td${x.rtl ? ` align="${x.align}"` : alignAttr(x.align)} style="padding:${i ? x.gap + 4 : 0}px 0 0 0;">${block}</td></tr>`);
  if (!rows.length) return "";
  // Only a table as wide as the message can stand in its middle or at its far side.
  const full = x.align !== "left" || x.rtl;
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" lang="${x.language}" dir="${x.rtl ? "rtl" : "ltr"}"${full ? ' width="100%"' : ""} style="border-collapse:separate;border-spacing:0;${full ? "width:100%;" : ""}${textStyle(x)}">\n${rows.join("\n")}\n</table>`;
}

/** The same signature in words, for programs that show no formatting. */
export function renderPlainText(config: SignatureConfig, options: RenderOptions = {}): string {
  const x = contextOf(config, { ...options, screen: false, keep: [] });
  const { d } = x;
  const entry = (label: string, text: string) => `${label}${x.colon} ${text}`;
  const line = (...parts: string[]) => parts.map((text) => text.trim()).filter(Boolean);
  const buttons = [x.c.cta, x.c.meeting].filter((one) => one.enabled && one.text.trim() && safeLink(one.url)).map((one) => entry(one.text.trim(), safeLink(one.url)));
  const lines = [
    line(d.fullName, d.pronouns && `(${d.pronouns.trim()})`).join(" "),
    line(d.jobTitle, d.department).join(x.rtl ? "، " : ", "),
    d.company.trim(),
    ...contactItems(x).map((item) => entry(item.word, item.key === "whatsapp" ? item.href : item.text)),
    socialLinks(x).map((one) => entry(one.meta.short, one.href)).join("\n"),
    ...buttons,
  ].filter(Boolean);
  const says = banner(x) ? x.c.banner.alt.trim() || x.d.company.trim() : "";
  const leads = says ? safeLink(x.c.banner.linkUrl) : "";
  if (says) lines.push(leads ? entry(says, leads) : says);
  if (x.c.disclaimer.enabled && x.c.disclaimer.text.trim()) lines.push("", x.c.disclaimer.text.trim());
  return lines.join("\n");
}

/** A complete page around the signature, for files. */
export function renderDocument(signature: string, { title, language = "en", rtl = false }: { title: string; language?: string; rtl?: boolean }): string {
  return `<!DOCTYPE html>
<html lang="${esc(language)}" dir="${rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:16px;background-color:#FFFFFF;">
${signature}
</body>
</html>
`;
}

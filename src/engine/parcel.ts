// What goes into the ZIP of a team: for everybody a page to copy from, and the other forms when they are wanted.
import { locale, rtl, t } from "@/i18n";
import { copyPage } from "./letters";
import { esc } from "./links";
import { htmlFile, outlookFolder } from "./out";
import { PROGRAMS, type Step } from "./programs";
import { renderDocument, renderPlainText, renderSignature } from "./render";
import type { SignatureConfig } from "./types";
import type { ZipFile } from "./zip";

/** Forms besides the page. Each goes into a folder of its own. */
export interface Extras {
  html: boolean;
  outlook: boolean;
  text: boolean;
}

/** A step as HTML, with the names of buttons in bold type. */
const lineOf = ({ text, labels = {} }: Step): string =>
  t(text)
    .split(/(\{\w+\})/)
    .map((part) => {
      const slot = /^\{(\w+)\}$/.exec(part)?.[1];
      if (slot === "paste" || slot === "macPaste") return `<bdi>${slot === "paste" ? "Ctrl+V" : "⌘V"}</bdi>`;
      return slot && Object.hasOwn(labels, slot) ? `<strong>${esc(t(labels[slot]))}</strong>` : esc(part);
    })
    .join("");

/** The page one person opens. It is written in the language of this app. */
function pageFor(config: SignatureConfig, language: string, name: string): string {
  return copyPage({
    title: name ? t("The signature of {name}", { name }) : t("Your signature"),
    lead: t("Copy it here and paste it into the signature settings of your mail program."),
    button: t("Copy signature"),
    codeButton: t("Copy the code"),
    done: t("Copied. Now paste it."),
    refused: t("The browser does not copy by itself. The signature is marked: press Ctrl+C, or ⌘C on a Mac."),
    heading: t("Where it goes"),
    steps: PROGRAMS.map((program) => ({ program: t(program.name), lines: program.steps.map(lineOf) })),
    signature: renderSignature(config, { language }),
    plain: renderPlainText(config, { language }),
    language: locale(),
    rtl: rtl(),
  });
}

/** The files of one person. */
export function filesFor(config: SignatureConfig, language: string, name: string, stem: string, extras: Extras): ZipFile[] {
  return [
    { name: `${stem}.html`, data: pageFor(config, language, name) },
    ...(extras.html ? [{ name: `HTML/${stem}.html`, data: htmlFile(config, language, stem) }] : []),
    ...(extras.outlook ? outlookFolder(config, language, stem).map((file) => ({ ...file, name: `Outlook/${file.name}` })) : []),
    ...(extras.text ? [{ name: `Text/${stem}.txt`, data: renderPlainText(config, { language }) }] : []),
  ];
}

export interface Listed {
  name: string;
  stem: string;
  html: string;
}

/** All signatures below each other, to look them over in one go. */
export function overview(people: readonly Listed[], title: string): string {
  const entries = people.map(
    ({ name, stem, html }) =>
      `<div style="margin:0 0 28px 0;padding:0 0 28px 0;border-bottom:1px solid #BCCBE2;"><p style="margin:0 0 14px 0;font-family:sans-serif;font-size:15px;"><a href="${esc(encodeURIComponent(stem))}.html" style="color:#1C55B0;">${esc(name || stem)}</a></p>${html}</div>`,
  );
  return renderDocument(`<h1 style="margin:0 0 28px 0;font-family:Palatino,Georgia,serif;font-size:32px;color:#13284B;">${esc(title)}</h1>\n${entries.join("\n")}`, { title, language: locale(), rtl: rtl() });
}

// A finished signature as files. Pictures that have no public address yet travel inside them.
import { contentId, type OwnPicture, outlookFiles, outlookPicture, testLetter } from "./letters";
import { esc, safeImage } from "./links";
import { renderDocument, renderPlainText, renderSignature } from "./render";
import type { PictureKind, SignatureConfig } from "./types";
import { isRtl } from "./words";
import type { ZipFile } from "./zip";

const KINDS: readonly PictureKind[] = ["photo", "logo", "banner"];

/** The HTML, with the pictures that are only on this device called by the names a file gives them. */
function withOwn(config: SignatureConfig, language: string, nameOf: (picture: OwnPicture) => string): { html: string; pictures: OwnPicture[] } {
  const own = (kind: PictureKind): OwnPicture => ({ kind, data: config.local[kind] });
  const html = renderSignature(config, { language, picture: (kind, address) => safeImage(address) || (config.local[kind] ? nameOf(own(kind)) : "") });
  // A layout without a photo needs no photo either.
  return { html, pictures: KINDS.map(own).filter((one) => one.data && html.includes(`src="${esc(nameOf(one))}"`)) };
}

const page = (config: SignatureConfig, language: string, title: string, inner: string): string => {
  const own = config.language || language;
  return renderDocument(inner, { title, language: own, rtl: isRtl(own) });
};

/** A web page with nothing but the signature in it. */
export const htmlFile = (config: SignatureConfig, language: string, title: string): string => page(config, language, title, renderSignature(config, { language }));

/** A letter to oneself, to see the signature where it will be read. */
export function letterFile(config: SignatureConfig, language: string, { subject, text, date }: { subject: string; text: string; date: Date }): string {
  const { html, pictures } = withOwn(config, language, (one) => `cid:${contentId(one.kind)}`);
  const words = `<p style="margin:0 0 20px 0;font-family:${config.style.fontFamily.replace(/"/g, "'")};font-size:${config.style.fontSize}px;">${esc(text)}</p>`;
  return testLetter({ to: config.details.email, subject, html: page(config, language, subject, `${words}\n${html}`), plain: `${text}\n\n${renderPlainText(config, { language })}`, date, pictures });
}

/** The files of a signature for the folder of classic Outlook. */
export function outlookFolder(config: SignatureConfig, language: string, stem: string): ZipFile[] {
  const { html, pictures } = withOwn(config, language, (one) => outlookPicture(stem, one).split("/").map(encodeURIComponent).join("/"));
  return outlookFiles(stem, page(config, language, stem, html), renderPlainText(config, { language }), pictures);
}

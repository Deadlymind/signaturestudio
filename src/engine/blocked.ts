// The signature in a program that holds pictures back until the reader agrees.
import { stylesOf, tokens } from "./html";
import { esc } from "./links";

/** Every picture becomes an empty frame of its size with the words that stand in for it. */
export function withoutPictures(html: string): string {
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const [token] = tokens(tag);
    if (token?.kind !== "open") return "";
    const { alt = "", width, height } = token.attrs;
    const across = Number.parseInt(stylesOf(token.attrs).width ?? width, 10) || 0;
    const small = across < 40;
    const size = small ? "" : `box-sizing:border-box;width:${across}px;${height ? `height:${Number.parseInt(height, 10)}px;` : "min-height:34px;"}overflow:hidden;`;
    return `<span style="display:inline-block;${size}padding:${small ? "0 3px" : "5px 6px"};border:1px solid #8293B3;font-size:12px;line-height:16px;">${esc(alt)}</span>`;
  });
}

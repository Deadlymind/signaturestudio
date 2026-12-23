// Two common ways in which mail programs turn a message dark. Every program has its own rules and
// changes them now and then, so this is a rehearsal and not a promise.
import { contrast, fromHsl, hslOf } from "./colour";
import { stylesOf, tokens } from "./html";

/** "partial": light grounds get dark and dark words light, the rest stays. "full": every colour is turned over. */
export type DarkKind = "partial" | "full";
type Role = "ground" | "text" | "line";

/** White paper becomes this, not black. */
const NIGHT = 0.12;

export function darkColour(hex: string, role: Role, kind: DarkKind): string {
  const [h, s, l] = hslOf(hex);
  if (kind === "partial" && (role === "text" ? l >= 0.5 : l < 0.5)) return hex;
  return fromHsl([h, s, NIGHT + (1 - NIGHT) * (1 - l)]);
}

export const darkPaper = darkColour("#FFFFFF", "ground", "partial");

/** The signature after a mail program has been over it. Pictures stay as they are, as they do in reality. */
export function darken(html: string, kind: DarkKind): string {
  return html
    .replace(/ bgcolor="(#[0-9a-f]{6})"/gi, (_, colour: string) => ` bgcolor="${darkColour(colour, "ground", kind)}"`)
    .replace(/ style="[^"]*"/g, (style) =>
      style.replace(/(background-color:|border[a-z-]*:[^;"]*?|color:)(#[0-9a-f]{6})/gi, (_, before: string, colour: string) => before + darkColour(colour, before.startsWith("background") ? "ground" : before.startsWith("border") ? "line" : "text", kind)),
    );
}

/**
 * For the pages of this app: every colour in both versions, so that a preview follows the colours of
 * the page around it without being drawn again. Older browsers keep the light one.
 */
export function bothWays(html: string): string {
  return html
    .replace(/ bgcolor="#[0-9a-f]{6}"/gi, "")
    .replace(/ style="[^"]*"/g, (style) =>
      style.replace(/(background-color|border(?:-(?:top|left|right|bottom))?|color):([^;"]*?)(#[0-9a-f]{6})(?=[;"])/gi, (whole, property: string, before: string, colour: string) => {
        const role: Role = property === "background-color" ? "ground" : property === "color" ? "text" : "line";
        const dark = darkColour(colour, role, "partial");
        return dark === colour ? whole : `${whole};${property}:${before}light-dark(${colour},${dark})`;
      }),
    );
}

export interface Pair {
  text: string;
  colour: string;
  ground: string;
}

/** Every piece of text with its colour and what it stands on. */
export function pairsOf(html: string, paper = "#FFFFFF"): Pair[] {
  const pairs: Pair[] = [];
  const open: { tag: string; colour: string; ground: string }[] = [{ tag: "", colour: "#000000", ground: paper }];
  for (const token of tokens(html)) {
    const now = open[open.length - 1];
    if (token.kind === "open" && !token.closed) {
      const styles = stylesOf(token.attrs);
      const hex = (value?: string) => (/^#[0-9a-f]{6}$/i.test(value ?? "") ? (value as string).toUpperCase() : undefined);
      open.push({ tag: token.tag, colour: hex(styles.color) ?? now.colour, ground: hex(styles["background-color"]) ?? hex(token.attrs.bgcolor) ?? now.ground });
    } else if (token.kind === "close") {
      const at = open.map((one) => one.tag).lastIndexOf(token.tag);
      if (at > 0) open.length = at;
    } else if (token.kind === "text" && /[\p{L}\p{N}]/u.test(token.text)) {
      pairs.push({ text: token.text.trim(), colour: now.colour, ground: now.ground });
    }
  }
  return pairs;
}

/** The three pages a signature is read on. */
export const STAGES = ["light", "partial", "full"] as const;
export type Stage = (typeof STAGES)[number];

const staged = (pair: Pair, stage: Stage): Pair => (stage === "light" ? pair : { ...pair, colour: darkColour(pair.colour, "text", stage), ground: darkColour(pair.ground, "ground", stage) });

export const contrastOn = (pair: Pair, stage: Stage): number => {
  const { colour, ground } = staged(pair, stage);
  return contrast(colour, ground);
};

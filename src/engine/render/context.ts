// What every block needs to know, worked out once.
import { textOn } from "../colour";
import { inLanguage, readField } from "../fields";
import { safeImage } from "../links";
import type { Alignment, FieldPath, PictureKind, SignatureConfig, SignatureDetails, SignatureStyle, TemplateId } from "../types";
import { colonOf, isRtl, startOf, type Words, wordsOf } from "../words";

export interface RenderOptions {
  layout?: TemplateId;
  /** The language to use when the signature has none of its own. */
  language?: string;
  /** Today as 2026-05-31, so that a banner ends on its day. */
  today?: string;
  /** Drawn inside this app: marks for every field and part, and nothing that leads away from the page. */
  screen?: boolean;
  /** Fields that keep their place while they are empty, so that somebody can write into them. */
  keep?: readonly FieldPath[];
  /** Where the picture comes from, or "" to leave it out. */
  picture?: (kind: PictureKind, address: string) => string;
}

export interface Ctx {
  c: SignatureConfig;
  d: SignatureDetails;
  s: SignatureStyle;
  font: string;
  fs: number;
  accent: string;
  onAccent: string;
  text: string;
  muted: string;
  /** Between sections, between lines, and between columns. */
  gap: number;
  lineGap: number;
  colGap: number;
  /** The side of the letter, or "" when that is the left and the lines begin there anyway. From right to left it is always said. */
  align: Alignment | "";
  language: string;
  rtl: boolean;
  words: Words;
  colon: string;
  today: string;
  screen: boolean;
  keep: ReadonlySet<FieldPath>;
  picture: (kind: PictureKind, address: string) => string;
}

export const today = (): string => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

export function contextOf(config: SignatureConfig, options: RenderOptions = {}): Ctx {
  const language = config.language || options.language || "en";
  const c = inLanguage(config, language);
  const s = c.style;
  const rtl = isRtl(language);
  const side = s.alignment || startOf(language);
  return {
    c,
    d: c.details,
    s,
    // Double quotes would end the style attribute.
    font: s.fontFamily.replace(/"/g, "'"),
    fs: s.fontSize,
    accent: s.accentColor,
    onAccent: textOn(s.accentColor),
    text: s.textColor,
    muted: s.mutedColor,
    gap: s.spacing,
    lineGap: Math.max(1, Math.round(s.spacing / 4)),
    colGap: Math.round(s.spacing * 1.6),
    align: side === "left" && !rtl ? "" : side,
    language,
    rtl,
    words: wordsOf(language),
    colon: colonOf(language),
    today: options.today ?? today(),
    screen: options.screen ?? false,
    keep: new Set(options.keep),
    picture: options.picture ?? ((_kind, address) => safeImage(address)),
  };
}

/** Written, or held open for somebody to write into. */
export const has = (x: Ctx, path: FieldPath): boolean => readField(x.c, path).trim() !== "" || x.keep.has(path);

/** The name of a field or a part, for this app's own pages only. */
export const mark = (x: Ctx, path?: FieldPath): string => (x.screen && path ? ` data-field="${path}"` : "");
export const part = (x: Ctx, name: string): string => (x.screen ? ` data-part="${name}"` : "");

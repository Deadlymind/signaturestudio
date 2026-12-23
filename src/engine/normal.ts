// Whatever comes from storage or from a file is checked field by field before the app uses it:
// types, lengths, limits. A damaged file can leave something out, but it cannot break the editor.
import { isColour } from "./colour";
import { FONT_OPTIONS, LAYOUTS } from "./looks";
import { NETWORK_ORDER } from "./networks";
import { FIELDS, type FieldPath, type LocalPictures, type PictureKind, type SignatureConfig, type SocialLink, type Variant } from "./types";
import { VARIANT_FIELDS } from "./fields";
import { signatureLanguages } from "./words";

/** The limits of every number, for the engine and for the sliders alike. */
export const LIMITS = {
  fontSize: [10, 18],
  nameSize: [12, 32],
  photoSize: [40, 160],
  logoWidth: [40, 240],
  spacing: [2, 28],
  socialIconSize: [14, 36],
  radius: [0, 24],
  bannerWidth: [200, 600],
} as const;

/** A signature with nothing written in it yet. */
export function blankConfig(): SignatureConfig {
  return {
    version: 1,
    templateId: "classic",
    language: "",
    details: { fullName: "", pronouns: "", jobTitle: "", department: "", company: "", email: "", phone: "", mobile: "", website: "", address: "", photoUrl: "", logoUrl: "", logoLinkUrl: "" },
    socials: NETWORK_ORDER.map((network) => ({ network, url: "", enabled: false })),
    whatsapp: { enabled: false, number: "", message: "", label: "" },
    cta: { enabled: false, text: "", url: "", variant: "filled", radius: 4 },
    meeting: { enabled: false, text: "", url: "" },
    banner: { enabled: false, imageUrl: "", linkUrl: "", alt: "", width: 480, until: "" },
    disclaimer: { enabled: false, text: "" },
    style: {
      accentColor: "#1C55B0",
      textColor: "#13284B",
      mutedColor: "#4F6079",
      fontFamily: FONT_OPTIONS[0].value,
      fontSize: 14,
      nameSize: 20,
      photoSize: 96,
      photoShape: "circle",
      logoWidth: 120,
      alignment: "left",
      spacing: 12,
      socialIconStyle: "text",
      socialIconSize: 20,
      contactLabelStyle: "letter",
    },
    variants: [],
    local: { photo: "", logo: "", banner: "" },
  };
}

type Obj = Record<string, unknown>;
export const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const part = (value: unknown): Obj => (isObj(value) ? value : {});

/** The cut must not fall inside an emoji, and half of one anywhere makes encodeURIComponent throw. */
export const cleanText = (text: string, most: number): string => text.slice(0, most).replace(/([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uD800-\uDFFF]/g, "$1");

const bool = (value: unknown, otherwise: boolean): boolean => (typeof value === "boolean" ? value : otherwise);
const num = (value: unknown, otherwise: number, [min, max]: readonly [number, number]): number => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : otherwise;
};
const oneOf = <T extends string>(value: unknown, options: readonly T[], otherwise: T): T => options.find((option) => option === value) ?? otherwise;
const colour = (value: unknown, otherwise: string): string => (isColour(value) ? value.toUpperCase() : otherwise);

/** True for a day that exists, written as 2026-05-31. */
export const isDay = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value);
};

const isPicture = (value: unknown): value is string => typeof value === "string" && value.length < 900_000 && /^data:image\/(png|jpeg|gif);base64,[A-Za-z0-9+/]+=*$/.test(value);

function socialsOf(value: unknown): SocialLink[] {
  // The order is the person's own. Networks that are new since then come at the end.
  const list: SocialLink[] = [];
  for (const entry of Array.isArray(value) ? value : []) {
    const network = isObj(entry) ? NETWORK_ORDER.find((one) => one === entry.network) : undefined;
    if (!network || list.some((one) => one.network === network)) continue;
    const { url, enabled } = entry as Obj;
    list.push({ network, url: typeof url === "string" ? cleanText(url, 2000) : "", enabled: bool(enabled, false) });
  }
  return [...list, ...NETWORK_ORDER.filter((network) => !list.some((one) => one.network === network)).map((network) => ({ network, url: "", enabled: false }))];
}

function variantsOf(value: unknown): Variant[] {
  const list: Variant[] = [];
  for (const entry of Array.isArray(value) ? value : []) {
    if (!isObj(entry)) continue;
    const language = signatureLanguages.find((one) => one === entry.language);
    if (!language || list.some((one) => one.language === language)) continue;
    const texts: Variant["texts"] = {};
    for (const path of VARIANT_FIELDS) {
      const text = part(entry.texts)[path];
      if (typeof text === "string" && text) texts[path] = cleanText(text, FIELDS[path]);
    }
    list.push({ language, texts });
  }
  return list;
}

export function normalizeConfig(input: unknown, base: SignatureConfig = blankConfig()): SignatureConfig {
  if (!isObj(input)) return base;
  const text = (path: FieldPath): string => {
    const [group, key] = path.split(".");
    const value = part(input[group])[key];
    return typeof value === "string" ? cleanText(value, FIELDS[path]) : ((base as unknown as Record<string, Record<string, string>>)[group][key]);
  };
  const [style, cta, meeting, whatsapp, banner, disclaimer, local] = [input.style, input.cta, input.meeting, input.whatsapp, input.banner, input.disclaimer, input.local].map(part);
  const s = base.style;
  const pictures = Object.fromEntries((["photo", "logo", "banner"] as PictureKind[]).map((kind) => [kind, isPicture(local[kind]) ? local[kind] : ""])) as LocalPictures;
  return {
    version: 1,
    templateId: oneOf(input.templateId, LAYOUTS.map((layout) => layout.id), base.templateId),
    language: oneOf(input.language, signatureLanguages, base.language),
    details: {
      fullName: text("details.fullName"),
      pronouns: text("details.pronouns"),
      jobTitle: text("details.jobTitle"),
      department: text("details.department"),
      company: text("details.company"),
      email: text("details.email"),
      phone: text("details.phone"),
      mobile: text("details.mobile"),
      website: text("details.website"),
      address: text("details.address"),
      photoUrl: text("details.photoUrl"),
      logoUrl: text("details.logoUrl"),
      logoLinkUrl: text("details.logoLinkUrl"),
    },
    socials: Array.isArray(input.socials) ? socialsOf(input.socials) : base.socials,
    whatsapp: { enabled: bool(whatsapp.enabled, base.whatsapp.enabled), number: text("whatsapp.number"), message: text("whatsapp.message"), label: text("whatsapp.label") },
    cta: {
      enabled: bool(cta.enabled, base.cta.enabled),
      text: text("cta.text"),
      url: text("cta.url"),
      variant: oneOf(cta.variant, ["filled", "outline"], base.cta.variant),
      radius: num(cta.radius, base.cta.radius, LIMITS.radius),
    },
    meeting: { enabled: bool(meeting.enabled, base.meeting.enabled), text: text("meeting.text"), url: text("meeting.url") },
    banner: {
      enabled: bool(banner.enabled, base.banner.enabled),
      imageUrl: text("banner.imageUrl"),
      linkUrl: text("banner.linkUrl"),
      alt: text("banner.alt"),
      width: num(banner.width, base.banner.width, LIMITS.bannerWidth),
      until: isDay(banner.until) ? banner.until : "",
    },
    disclaimer: { enabled: bool(disclaimer.enabled, base.disclaimer.enabled), text: text("disclaimer.text") },
    style: {
      accentColor: colour(style.accentColor, s.accentColor),
      textColor: colour(style.textColor, s.textColor),
      mutedColor: colour(style.mutedColor, s.mutedColor),
      fontFamily: oneOf(style.fontFamily, FONT_OPTIONS.map((font) => font.value), s.fontFamily),
      fontSize: num(style.fontSize, s.fontSize, LIMITS.fontSize),
      nameSize: num(style.nameSize, s.nameSize, LIMITS.nameSize),
      photoSize: num(style.photoSize, s.photoSize, LIMITS.photoSize),
      photoShape: oneOf(style.photoShape, ["circle", "rounded", "square"], s.photoShape),
      logoWidth: num(style.logoWidth, s.logoWidth, LIMITS.logoWidth),
      alignment: oneOf(style.alignment, ["left", "center", "right"], s.alignment),
      spacing: num(style.spacing, s.spacing, LIMITS.spacing),
      socialIconStyle: oneOf(style.socialIconStyle, ["brand", "accent", "mono", "badge", "text"], s.socialIconStyle),
      socialIconSize: num(style.socialIconSize, s.socialIconSize, LIMITS.socialIconSize),
      contactLabelStyle: oneOf(style.contactLabelStyle, ["icon", "letter", "word", "none"], s.contactLabelStyle),
    },
    variants: variantsOf(input.variants),
    local: pictures,
  };
}

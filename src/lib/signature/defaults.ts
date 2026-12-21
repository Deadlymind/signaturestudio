import { NETWORK_ORDER, TEMPLATES, FONT_OPTIONS } from "./constants";
import type {
  Alignment,
  ContactLabelStyle,
  PhotoShape,
  SignatureConfig,
  SocialIconStyle,
  SocialLink,
  SocialNetwork,
  TemplateId,
} from "./types";

export const SAMPLE_PHOTO = "https://randomuser.me/api/portraits/women/44.jpg";
export const SAMPLE_LOGO = "https://placehold.co/360x100/0F172A/FFFFFF/png?text=NORTHWIND&font=montserrat";
// Email clients need an absolute HTTPS image URL, even in an exported file.
export const SAMPLE_BANNER = "https://signaturestudio.deadlymind.com/locales/banner-en.png";

export function createDefaultConfig(): SignatureConfig {
  const enabledByDefault: SocialNetwork[] = ["linkedin", "x", "instagram"];
  const sampleUrls: Partial<Record<SocialNetwork, string>> = {
    linkedin: "https://www.linkedin.com/in/avery-morgan",
    x: "https://x.com/averymorgan",
    instagram: "https://www.instagram.com/northwind.studio",
  };
  return {
    version: 1,
    templateId: "classic",
    details: {
      fullName: "Avery Morgan",
      pronouns: "",
      jobTitle: "Head of Partnerships",
      department: "",
      company: "Northwind Studio",
      email: "avery@northwind.studio",
      phone: "+1 (555) 014-2290",
      mobile: "",
      website: "https://northwind.studio",
      address: "500 Market Street, San Francisco, CA",
      photoUrl: SAMPLE_PHOTO,
      logoUrl: SAMPLE_LOGO,
      logoLinkUrl: "",
    },
    socials: NETWORK_ORDER.map((network) => ({
      network,
      url: sampleUrls[network] ?? "",
      enabled: enabledByDefault.includes(network),
    })),
    whatsapp: {
      enabled: false,
      number: "",
      message: "Hi! I found you through your email signature.",
      label: "Chat on WhatsApp",
    },
    cta: {
      enabled: true,
      text: "Visit our website",
      url: "https://northwind.studio",
      variant: "filled",
      radius: 6,
    },
    meeting: {
      enabled: false,
      text: "Book a meeting",
      url: "https://cal.com/",
    },
    banner: {
      enabled: false,
      imageUrl: SAMPLE_BANNER,
      linkUrl: "https://northwind.studio",
      alt: "Spring launch — save 20%",
      width: 480,
    },
    disclaimer: {
      enabled: false,
      text: "This email and any attachments are confidential and intended solely for the addressee. If you have received this email in error, please notify the sender and delete it. Any unauthorised use, disclosure or copying is prohibited.",
    },
    style: {
      accentColor: "#2563EB",
      textColor: "#1F2937",
      mutedColor: "#6B7280",
      fontFamily: FONT_OPTIONS[0].value,
      fontSize: 13,
      nameSize: 18,
      photoSize: 88,
      photoShape: "circle",
      logoWidth: 120,
      alignment: "left",
      spacing: 10,
      socialIconStyle: "brand",
      socialIconSize: 20,
      contactLabelStyle: "icon",
    },
  };
}

/* ---------------------------------------------------------------------------
 * Normalisation: imported JSON / localStorage data is untrusted. Every value is
 * type-checked and clamped, and anything missing falls back to the defaults, so
 * a malformed file can never crash the editor.
 * ------------------------------------------------------------------------- */

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback: string, max = 2000): string =>
  // The cut must not fall inside an emoji: half of one makes encodeURIComponent throw, which crashed the
  // editor on every load.
  // A lone surrogate anywhere (not only at the cut) makes encodeURIComponent throw as well.
  typeof v === "string" ? v.slice(0, max).replace(/([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uD800-\uDFFF]/g, "$1") : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);
const num = (v: unknown, fallback: number, min: number, max: number): number => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback;
const color = (v: unknown, fallback: string): string =>
  typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : fallback;

const TEMPLATE_IDS = TEMPLATES.map((t) => t.id) as readonly TemplateId[];

export function normalizeConfig(input: unknown, d = createDefaultConfig()): SignatureConfig {
  if (!isObj(input)) return d;

  const details = isObj(input.details) ? input.details : {};
  const style = isObj(input.style) ? input.style : {};
  const cta = isObj(input.cta) ? input.cta : {};
  const meeting = isObj(input.meeting) ? input.meeting : {};
  const whatsapp = isObj(input.whatsapp) ? input.whatsapp : {};
  const banner = isObj(input.banner) ? input.banner : {};
  const disclaimer = isObj(input.disclaimer) ? input.disclaimer : {};

  // Socials: keep the user's order, append any networks they don't have yet.
  const socials: SocialLink[] = [];
  if (Array.isArray(input.socials)) {
    for (const s of input.socials) {
      if (!isObj(s)) continue;
      const network = oneOf(s.network, NETWORK_ORDER, "linkedin");
      if (s.network !== network || socials.some((x) => x.network === network)) continue;
      socials.push({ network, url: str(s.url, ""), enabled: bool(s.enabled, false) });
    }
  }
  for (const n of NETWORK_ORDER) {
    if (!socials.some((s) => s.network === n)) socials.push({ network: n, url: "", enabled: false });
  }

  const fontValues = FONT_OPTIONS.map((f) => f.value);

  return {
    version: 1,
    templateId: oneOf(input.templateId, TEMPLATE_IDS, d.templateId),
    details: {
      fullName: str(details.fullName, d.details.fullName, 120),
      pronouns: str(details.pronouns, d.details.pronouns, 40),
      jobTitle: str(details.jobTitle, d.details.jobTitle, 160),
      department: str(details.department, d.details.department, 160),
      company: str(details.company, d.details.company, 160),
      email: str(details.email, d.details.email, 254),
      phone: str(details.phone, d.details.phone, 60),
      mobile: str(details.mobile, d.details.mobile, 60),
      website: str(details.website, d.details.website, 500),
      address: str(details.address, d.details.address, 300),
      photoUrl: str(details.photoUrl, d.details.photoUrl),
      logoUrl: str(details.logoUrl, d.details.logoUrl),
      logoLinkUrl: str(details.logoLinkUrl, d.details.logoLinkUrl),
    },
    socials,
    whatsapp: {
      enabled: bool(whatsapp.enabled, d.whatsapp.enabled),
      number: str(whatsapp.number, d.whatsapp.number, 40),
      message: str(whatsapp.message, d.whatsapp.message, 300),
      label: str(whatsapp.label, d.whatsapp.label, 60),
    },
    cta: {
      enabled: bool(cta.enabled, d.cta.enabled),
      text: str(cta.text, d.cta.text, 60),
      url: str(cta.url, d.cta.url),
      variant: oneOf(cta.variant, ["filled", "outline"] as const, d.cta.variant),
      radius: num(cta.radius, d.cta.radius, 0, 24),
    },
    meeting: {
      enabled: bool(meeting.enabled, d.meeting.enabled),
      text: str(meeting.text, d.meeting.text, 60),
      url: str(meeting.url, d.meeting.url),
    },
    banner: {
      enabled: bool(banner.enabled, d.banner.enabled),
      imageUrl: str(banner.imageUrl, d.banner.imageUrl),
      linkUrl: str(banner.linkUrl, d.banner.linkUrl),
      alt: str(banner.alt, d.banner.alt, 200),
      width: num(banner.width, d.banner.width, 200, 600),
    },
    disclaimer: {
      enabled: bool(disclaimer.enabled, d.disclaimer.enabled),
      text: str(disclaimer.text, d.disclaimer.text, 3000),
    },
    style: {
      accentColor: color(style.accentColor, d.style.accentColor),
      textColor: color(style.textColor, d.style.textColor),
      mutedColor: color(style.mutedColor, d.style.mutedColor),
      fontFamily: oneOf(style.fontFamily, fontValues, d.style.fontFamily),
      fontSize: num(style.fontSize, d.style.fontSize, 10, 18),
      nameSize: num(style.nameSize, d.style.nameSize, 12, 32),
      photoSize: num(style.photoSize, d.style.photoSize, 40, 160),
      photoShape: oneOf<PhotoShape>(style.photoShape, ["circle", "rounded", "square"], d.style.photoShape),
      logoWidth: num(style.logoWidth, d.style.logoWidth, 40, 240),
      alignment: oneOf<Alignment>(style.alignment, ["left", "center", "right"], d.style.alignment),
      spacing: num(style.spacing, d.style.spacing, 2, 28),
      socialIconStyle: oneOf<SocialIconStyle>(
        style.socialIconStyle,
        ["brand", "accent", "mono", "badge", "text"],
        d.style.socialIconStyle,
      ),
      socialIconSize: num(style.socialIconSize, d.style.socialIconSize, 14, 36),
      contactLabelStyle: oneOf<ContactLabelStyle>(
        style.contactLabelStyle,
        ["icon", "letter", "word", "none"],
        d.style.contactLabelStyle,
      ),
    },
  };
}

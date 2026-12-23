export type TemplateId = "classic" | "modern" | "minimal" | "corporate" | "centered" | "executive" | "accent-bar" | "card" | "split" | "compact";

export type TemplateCategory = "corporate" | "minimalist" | "modern";

export type SocialNetwork =
  | "linkedin"
  | "x"
  | "facebook"
  | "instagram"
  | "youtube"
  | "github"
  | "tiktok"
  | "behance"
  | "dribbble"
  | "pinterest"
  | "medium"
  | "telegram"
  | "threads"
  | "discord";

export interface SocialLink {
  network: SocialNetwork;
  url: string;
  enabled: boolean;
}

export type Alignment = "left" | "center" | "right";
export type PhotoShape = "circle" | "rounded" | "square";
/** brand = the network's colour, accent = the signature's, mono = text colour, badge = white on a coloured circle, text = words instead of pictures */
export type SocialIconStyle = "brand" | "accent" | "mono" | "badge" | "text";
/** icon = small pictures, letter = "T:", word = "Phone:", none = the values alone */
export type ContactLabelStyle = "icon" | "letter" | "word" | "none";

export interface SignatureDetails {
  fullName: string;
  pronouns: string;
  jobTitle: string;
  department: string;
  company: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  address: string;
  photoUrl: string;
  logoUrl: string;
  logoLinkUrl: string;
}

export interface SignatureStyle {
  accentColor: string;
  textColor: string;
  mutedColor: string;
  fontFamily: string;
  fontSize: number;
  nameSize: number;
  photoSize: number;
  photoShape: PhotoShape;
  logoWidth: number;
  /** A side of the letter that somebody has picked, or "": the side where the language of the signature begins. */
  alignment: Alignment | "";
  spacing: number;
  socialIconStyle: SocialIconStyle;
  socialIconSize: number;
  contactLabelStyle: ContactLabelStyle;
}

export interface CtaConfig {
  enabled: boolean;
  text: string;
  url: string;
  variant: "filled" | "outline";
  radius: number;
}

export interface MeetingConfig {
  enabled: boolean;
  text: string;
  url: string;
}

export interface WhatsAppConfig {
  enabled: boolean;
  number: string;
  message: string;
  label: string;
}

export interface BannerConfig {
  enabled: boolean;
  imageUrl: string;
  linkUrl: string;
  alt: string;
  width: number;
  /** The last day it is shown, as 2026-05-31. Empty: no end. */
  until: string;
}

export interface DisclaimerConfig {
  enabled: boolean;
  text: string;
}

export type PictureKind = "photo" | "logo" | "banner";
/** Pictures that are only on this device so far, as data addresses. */
export type LocalPictures = Record<PictureKind, string>;

/** Every text of a signature, by the place it is kept. The number is the most letters it may have. */
export const FIELDS = {
  "details.fullName": 120,
  "details.pronouns": 40,
  "details.jobTitle": 160,
  "details.department": 160,
  "details.company": 160,
  "details.email": 254,
  "details.phone": 60,
  "details.mobile": 60,
  "details.website": 500,
  "details.address": 300,
  "details.photoUrl": 2000,
  "details.logoUrl": 2000,
  "details.logoLinkUrl": 2000,
  "whatsapp.number": 40,
  "whatsapp.message": 300,
  "whatsapp.label": 60,
  "cta.text": 60,
  "cta.url": 2000,
  "meeting.text": 60,
  "meeting.url": 2000,
  "banner.imageUrl": 2000,
  "banner.linkUrl": 2000,
  "banner.alt": 200,
  "disclaimer.text": 3000,
} as const;
export type FieldPath = keyof typeof FIELDS;

/** The same signature in another language: only the texts that differ. */
export interface Variant {
  language: string;
  texts: Partial<Record<FieldPath, string>>;
}

export interface SignatureConfig {
  version: 1;
  templateId: TemplateId;
  /** The language of its labels and its reading direction. Empty: the language of the app. */
  language: string;
  details: SignatureDetails;
  socials: SocialLink[];
  whatsapp: WhatsAppConfig;
  cta: CtaConfig;
  meeting: MeetingConfig;
  banner: BannerConfig;
  disclaimer: DisclaimerConfig;
  style: SignatureStyle;
  variants: Variant[];
  local: LocalPictures;
}

export interface SavedSignature {
  id: string;
  name: string;
  updatedAt: string;
  config: SignatureConfig;
}

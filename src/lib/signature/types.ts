export type TemplateId =
  | "classic"
  | "modern"
  | "minimal"
  | "corporate"
  | "centered"
  | "executive"
  | "accent-bar"
  | "card"
  | "split"
  | "compact";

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
/** brand = official brand colour, accent = signature accent colour, mono = text colour, badge = coloured circle with white icon, text = plain text links (no images) */
export type SocialIconStyle = "brand" | "accent" | "mono" | "badge" | "text";
/** icon = small PNG icons, letter = "T:", "E:" style labels, word = "Phone:", none = values only */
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
  alignment: Alignment;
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
}

export interface DisclaimerConfig {
  enabled: boolean;
  text: string;
}

export interface SignatureConfig {
  version: 1;
  templateId: TemplateId;
  details: SignatureDetails;
  socials: SocialLink[];
  whatsapp: WhatsAppConfig;
  cta: CtaConfig;
  meeting: MeetingConfig;
  banner: BannerConfig;
  disclaimer: DisclaimerConfig;
  style: SignatureStyle;
}

export interface SavedSignature {
  id: string;
  name: string;
  updatedAt: string;
  config: SignatureConfig;
}

import type { SocialNetwork, TemplateCategory, TemplateId } from "./types";

export interface NetworkMeta {
  label: string;
  /** Official-ish brand colour, hex without # */
  brand: string;
  /** icons8 "ios-filled" icon name */
  icon: string;
  /** Short text used for the text-only social style */
  short: string;
  placeholder: string;
}

export const NETWORKS: Record<SocialNetwork, NetworkMeta> = {
  linkedin: { label: "LinkedIn", brand: "0A66C2", icon: "linkedin", short: "LinkedIn", placeholder: "https://www.linkedin.com/in/username" },
  x: { label: "X (Twitter)", brand: "000000", icon: "twitterx", short: "X", placeholder: "https://x.com/username" },
  facebook: { label: "Facebook", brand: "1877F2", icon: "facebook-new", short: "Facebook", placeholder: "https://www.facebook.com/page" },
  instagram: { label: "Instagram", brand: "E4405F", icon: "instagram-new", short: "Instagram", placeholder: "https://www.instagram.com/username" },
  youtube: { label: "YouTube", brand: "FF0000", icon: "youtube-play", short: "YouTube", placeholder: "https://www.youtube.com/@channel" },
  github: { label: "GitHub", brand: "181717", icon: "github", short: "GitHub", placeholder: "https://github.com/username" },
  tiktok: { label: "TikTok", brand: "000000", icon: "tiktok", short: "TikTok", placeholder: "https://www.tiktok.com/@username" },
  behance: { label: "Behance", brand: "1769FF", icon: "behance", short: "Behance", placeholder: "https://www.behance.net/username" },
  dribbble: { label: "Dribbble", brand: "EA4C89", icon: "dribbble", short: "Dribbble", placeholder: "https://dribbble.com/username" },
  pinterest: { label: "Pinterest", brand: "BD081C", icon: "pinterest", short: "Pinterest", placeholder: "https://www.pinterest.com/username" },
  medium: { label: "Medium", brand: "000000", icon: "medium-logo", short: "Medium", placeholder: "https://medium.com/@username" },
  telegram: { label: "Telegram", brand: "26A5E4", icon: "telegram-app", short: "Telegram", placeholder: "https://t.me/username" },
  threads: { label: "Threads", brand: "000000", icon: "threads", short: "Threads", placeholder: "https://www.threads.net/@username" },
  discord: { label: "Discord", brand: "5865F2", icon: "discord", short: "Discord", placeholder: "https://discord.gg/invite" },
};

export const NETWORK_ORDER: SocialNetwork[] = [
  "linkedin",
  "x",
  "facebook",
  "instagram",
  "youtube",
  "github",
  "tiktok",
  "behance",
  "dribbble",
  "pinterest",
  "medium",
  "telegram",
  "threads",
  "discord",
];

export const WHATSAPP_BRAND = "25D366";

/** Public PNG icon CDN (icons8). PNG is used because most email clients block SVG. */
export function iconUrl(name: string, hexColor: string, size = 96): string {
  const color = hexColor.replace("#", "").toUpperCase();
  return `https://img.icons8.com/ios-filled/${size}/${color}/${name}.png`;
}

export const CONTACT_ICONS = {
  phone: "phone",
  mobile: "iphone",
  email: "mail",
  website: "domain",
  address: "marker",
  whatsapp: "whatsapp",
  calendar: "calendar",
} as const;

export interface FontOption {
  label: string;
  value: string;
}

/** Email-safe font stacks only — web fonts are not reliably supported by email clients. */
export const FONT_OPTIONS: FontOption[] = [
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Tahoma", value: "Tahoma, Geneva, sans-serif" },
  { label: "Trebuchet MS", value: "'Trebuchet MS', Helvetica, sans-serif" },
  { label: "Segoe UI", value: "'Segoe UI', Tahoma, Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Palatino", value: "'Palatino Linotype', Palatino, Georgia, serif" },
  { label: "Courier New", value: "'Courier New', Courier, monospace" },
];

export const ACCENT_PRESETS = [
  "#2563EB",
  "#0F766E",
  "#7C3AED",
  "#DB2777",
  "#EA580C",
  "#CA8A04",
  "#16A34A",
  "#0F172A",
  "#B91C1C",
  "#0891B2",
];

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  category: TemplateCategory;
  description: string;
  usesPhoto: boolean;
  usesLogo: boolean;
}

export const TEMPLATES: TemplateMeta[] = [
  { id: "classic", name: "Classic", category: "corporate", description: "Photo beside your details with an accent divider. A safe choice for any company.", usesPhoto: true, usesLogo: true },
  { id: "modern", name: "Modern", category: "modern", description: "Large accent name, icon-led contact rows and a call-to-action.", usesPhoto: true, usesLogo: false },
  { id: "minimal", name: "Minimal", category: "minimalist", description: "A clean layout focused on text, without a photo or logo.", usesPhoto: false, usesLogo: false },
  { id: "corporate", name: "Corporate", category: "corporate", description: "Logo-first layout with a structured contact grid and rule.", usesPhoto: false, usesLogo: true },
  { id: "centered", name: "Centered", category: "modern", description: "Stacked and centered — great for creators and freelancers.", usesPhoto: true, usesLogo: false },
  { id: "executive", name: "Executive", category: "corporate", description: "Accent brand column with logo, details on the right.", usesPhoto: false, usesLogo: true },
  { id: "accent-bar", name: "Accent Bar", category: "modern", description: "A bold accent bar above a clean, confident layout.", usesPhoto: true, usesLogo: true },
  { id: "card", name: "Card", category: "modern", description: "Soft tinted card with rounded photo and social icons.", usesPhoto: true, usesLogo: false },
  { id: "split", name: "Split", category: "minimalist", description: "Name on the left, contact on the right, divided by a thin rule.", usesPhoto: false, usesLogo: false },
  { id: "compact", name: "Compact", category: "minimalist", description: "Two-line signature for replies and internal mail.", usesPhoto: false, usesLogo: false },
];

export const TEMPLATE_CATEGORIES: { id: TemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "corporate", label: "Corporate" },
  { id: "minimalist", label: "Minimalist" },
  { id: "modern", label: "Modern" },
];

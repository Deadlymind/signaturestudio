import { hostOf, safeLink } from "./links";
import type { SocialNetwork } from "./types";

interface Network {
  label: string;
  /** The network's own colour, without "#". */
  brand: string;
  /** Name of its picture in the public icon set. */
  icon: string;
  /** The name when words stand in for pictures. */
  short: string;
  /** Where profiles live. The first one completes a name typed without an address. */
  profile: string;
  hosts: readonly string[];
}

export const NETWORKS: Record<SocialNetwork, Network> = {
  linkedin: { label: "LinkedIn", brand: "0A66C2", icon: "linkedin", short: "LinkedIn", profile: "https://www.linkedin.com/in/", hosts: ["linkedin.com", "lnkd.in"] },
  x: { label: "X (Twitter)", brand: "000000", icon: "twitterx", short: "X", profile: "https://x.com/", hosts: ["x.com", "twitter.com"] },
  facebook: { label: "Facebook", brand: "1877F2", icon: "facebook-new", short: "Facebook", profile: "https://www.facebook.com/", hosts: ["facebook.com", "fb.com", "fb.me"] },
  instagram: { label: "Instagram", brand: "E4405F", icon: "instagram-new", short: "Instagram", profile: "https://www.instagram.com/", hosts: ["instagram.com"] },
  youtube: { label: "YouTube", brand: "FF0000", icon: "youtube-play", short: "YouTube", profile: "https://www.youtube.com/@", hosts: ["youtube.com", "youtu.be"] },
  github: { label: "GitHub", brand: "181717", icon: "github", short: "GitHub", profile: "https://github.com/", hosts: ["github.com", "github.io"] },
  tiktok: { label: "TikTok", brand: "000000", icon: "tiktok", short: "TikTok", profile: "https://www.tiktok.com/@", hosts: ["tiktok.com"] },
  behance: { label: "Behance", brand: "1769FF", icon: "behance", short: "Behance", profile: "https://www.behance.net/", hosts: ["behance.net"] },
  dribbble: { label: "Dribbble", brand: "EA4C89", icon: "dribbble", short: "Dribbble", profile: "https://dribbble.com/", hosts: ["dribbble.com"] },
  pinterest: { label: "Pinterest", brand: "BD081C", icon: "pinterest", short: "Pinterest", profile: "https://www.pinterest.com/", hosts: ["pinterest.com", "pin.it"] },
  medium: { label: "Medium", brand: "000000", icon: "medium-logo", short: "Medium", profile: "https://medium.com/@", hosts: ["medium.com"] },
  telegram: { label: "Telegram", brand: "26A5E4", icon: "telegram-app", short: "Telegram", profile: "https://t.me/", hosts: ["t.me", "telegram.me", "telegram.org"] },
  threads: { label: "Threads", brand: "000000", icon: "threads", short: "Threads", profile: "https://www.threads.net/@", hosts: ["threads.net", "threads.com"] },
  discord: { label: "Discord", brand: "5865F2", icon: "discord", short: "Discord", profile: "https://discord.gg/", hosts: ["discord.gg", "discord.com"] },
};

export const NETWORK_ORDER = Object.keys(NETWORKS) as SocialNetwork[];

/** Names on these networks may have a dot in them, so "wren.halloway" is a name and no address. */
const DOTTED: readonly SocialNetwork[] = ["instagram", "tiktok", "threads", "facebook", "youtube"];

/** The address of a profile. A bare name such as "@wren" is completed. */
export function socialHref(network: SocialNetwork, raw: string): string {
  const text = raw.trim();
  const { profile, hosts } = NETWORKS[network];
  const name = /^@?([\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*)$/u.exec(text)?.[1];
  if (name && !hosts.includes(name.toLowerCase().replace(/^www\./, "")) && (!name.includes(".") || text.startsWith("@") || DOTTED.includes(network))) {
    return safeLink(profile + encodeURIComponent(name));
  }
  return safeLink(text);
}

/** False when the address belongs to somebody else, such as a Facebook page in the LinkedIn field. */
export function fitsNetwork(network: SocialNetwork, href: string): boolean {
  const host = hostOf(href);
  // Pinterest has an address of its own in many countries.
  if (network === "pinterest" && /(^|\.)pinterest\.[a-z.]+$/.test(host)) return true;
  return NETWORKS[network].hosts.some((own) => host === own || host.endsWith(`.${own}`));
}

/** The network an address belongs to, if it is a known one. */
export const networkOf = (href: string): SocialNetwork | undefined => (safeLink(href) ? NETWORK_ORDER.find((network) => fitsNetwork(network, href)) : undefined);

export const ICON_HOST = "img.icons8.com";

/** Small pictures from a public icon service, as PNG: most mail programs show no SVG. */
export const iconUrl = (name: string, colour: string, size = 96): string => `https://${ICON_HOST}/ios-filled/${size}/${colour.replace("#", "").toUpperCase()}/${name}.png`;

export const CONTACT_ICONS = {
  phone: "phone",
  mobile: "iphone",
  email: "mail",
  website: "domain",
  whatsapp: "whatsapp",
  address: "marker",
} as const;
export type ContactKey = keyof typeof CONTACT_ICONS;

/** WhatsApp's green, dark enough to be read on white. */
export const WHATSAPP_BRAND = "128C4B";

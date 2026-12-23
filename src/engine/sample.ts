// The example everybody meets first: a person, a company and addresses that do not exist.
import { t } from "@/i18n";
import { readField, writeField } from "./fields";
import { HOME } from "./links";
import { blankConfig, normalizeConfig } from "./normal";
import type { FieldPath, SignatureConfig, SocialNetwork } from "./types";

/** These pictures are for looking. `safeImage` keeps them out of everything that leaves the app. */
export const SAMPLE_PHOTO = `${HOME}/sample/wren.png`;
export const SAMPLE_LOGO = `${HOME}/sample/pigeon-and-daughters.png`;
export const SAMPLE_BANNER = `${HOME}/sample/homing-season.png`;

const NOTICE =
  "This email and any attachments are confidential and intended solely for the addressee. If you have received this email in error, please notify the sender and delete it. Any unauthorised use, disclosure or copying is prohibited.";
const GREETING = "Hi! I found you through your email signature.";

const withSocials = (config: SignatureConfig, urls: Partial<Record<SocialNetwork, string>>): SignatureConfig => ({
  ...config,
  socials: config.socials.map((one) => (urls[one.network] ? { ...one, url: urls[one.network] ?? "", enabled: true } : one)),
});

export function sampleConfig(): SignatureConfig {
  const blank = blankConfig();
  return withSocials(
    {
      ...blank,
      details: {
        ...blank.details,
        fullName: "Wren Halloway",
        jobTitle: "Head of Return Flights",
        company: "Pigeon & Daughters",
        email: "wren@pigeon.example",
        phone: "+44 20 7946 0118",
        website: "https://pigeon.example",
        address: "The Loft, 3 Roost Lane, Norwich",
        photoUrl: SAMPLE_PHOTO,
        logoUrl: SAMPLE_LOGO,
      },
      whatsapp: { enabled: false, number: "", message: GREETING, label: "Chat on WhatsApp" },
      cta: { ...blank.cta, text: "Book a return flight", url: "https://pigeon.example/book" },
      meeting: { ...blank.meeting, text: "Book a meeting", url: "https://pigeon.example/meet" },
      banner: { ...blank.banner, imageUrl: SAMPLE_BANNER, linkUrl: "https://pigeon.example/homing-season", alt: "Homing season: every letter finds its way back" },
      disclaimer: { ...blank.disclaimer, text: NOTICE },
    },
    { linkedin: "https://www.linkedin.com/in/wren-halloway-example", instagram: "https://www.instagram.com/pigeon.and.daughters.example" },
  );
}

/** Texts of the example. They follow the language of the app, and the checks ask to replace the personal ones. */
export const SAMPLE_FIELDS = [
  "details.fullName",
  "details.jobTitle",
  "details.company",
  "details.email",
  "details.phone",
  "details.website",
  "details.address",
  "details.photoUrl",
  "details.logoUrl",
  "whatsapp.message",
  "whatsapp.label",
  "cta.text",
  "cta.url",
  "meeting.text",
  "meeting.url",
  "banner.alt",
  "banner.imageUrl",
  "banner.linkUrl",
  "disclaimer.text",
] as const satisfies readonly FieldPath[];

/** Texts that are useful to anybody and may stay when the example goes. */
const KEEPERS: readonly FieldPath[] = ["whatsapp.message", "whatsapp.label", "meeting.text", "disclaimer.text"];

export const isPersonal = (path: FieldPath): boolean => !KEEPERS.includes(path);

/** A new signature: empty lines, but with the useful texts ready for the day they are switched on. */
export function freshConfig(from: SignatureConfig = blankConfig()): SignatureConfig {
  const blank = blankConfig();
  const text = (now: string, ready: string) => now.trim() || t(ready);
  return {
    ...blank,
    templateId: from.templateId,
    language: from.language,
    style: from.style,
    whatsapp: { enabled: false, number: "", message: text(from.whatsapp.message, GREETING), label: text(from.whatsapp.label, "Chat on WhatsApp") },
    meeting: { enabled: false, url: "", text: text(from.meeting.text, "Book a meeting") },
    cta: { ...blank.cta, variant: from.cta.variant, radius: from.cta.radius, text: t("Visit our website") },
    disclaimer: { enabled: false, text: text(from.disclaimer.text, NOTICE) },
  };
}

/** The example of the earlier version, to recognise it in old drafts. Its texts have translations. */
export function formerSample(): SignatureConfig {
  const blank = blankConfig();
  return withSocials(
    {
      ...blank,
      details: {
        ...blank.details,
        fullName: "Avery Morgan",
        jobTitle: "Head of Partnerships",
        company: "Northwind Studio",
        email: "avery@northwind.studio",
        phone: "+1 (555) 014-2290",
        website: "https://northwind.studio",
        address: "500 Market Street, San Francisco, CA",
        photoUrl: "https://randomuser.me/api/portraits/women/44.jpg",
        logoUrl: "https://placehold.co/360x100/0F172A/FFFFFF/png?text=NORTHWIND&font=montserrat",
      },
      whatsapp: { enabled: false, number: "", message: GREETING, label: "Chat on WhatsApp" },
      cta: { enabled: true, text: "Visit our website", url: "https://northwind.studio", variant: "filled", radius: 6 },
      meeting: { enabled: false, text: "Book a meeting", url: "https://cal.com/" },
      banner: { enabled: false, imageUrl: `${HOME}/locales/banner-en.png`, linkUrl: "https://northwind.studio", alt: "Spring launch — save 20%", width: 480, until: "" },
      disclaimer: { enabled: false, text: NOTICE },
      style: {
        accentColor: "#2563EB",
        textColor: "#1F2937",
        mutedColor: "#6B7280",
        fontFamily: "Arial, Helvetica, sans-serif",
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
    },
    { linkedin: "https://www.linkedin.com/in/avery-morgan", x: "https://x.com/averymorgan", instagram: "https://www.instagram.com/northwind.studio" },
  );
}

const SEEDS = [sampleConfig(), formerSample()].flatMap((config) => SAMPLE_FIELDS.map((path) => readField(config, path)).filter(Boolean));
const PROFILES = new Set([sampleConfig(), formerSample()].flatMap((config) => config.socials.map((one) => one.url).filter(Boolean)));

/** What is still the example's, out of the fields that once were, in English or in the language of the app. */
export function stillSample(config: SignatureConfig, sample: readonly FieldPath[]): FieldPath[] {
  const known = new Set(SEEDS.flatMap((text) => [text, t(text)]));
  return sample.filter((path) => known.has(readField(config, path)));
}

/** The pages of the example on its networks. They stand in every signature that began with it. */
export const isSampleProfile = (url: string): boolean => PROFILES.has(url.trim());

/**
 * The signature as it is shown and copied: untouched texts of the example read in the language of the app.
 * Nothing a person wrote is ever looked up.
 */
export function shownConfig(config: SignatureConfig, sample: readonly FieldPath[], language: string): SignatureConfig {
  if (!sample.length || language === "en") return config;
  let shown = config;
  for (const path of stillSample(config, sample)) shown = writeField(shown, path, t(readField(config, path)));
  return shown;
}

/** The example with the look of somebody's signature. It shows the layouts while nothing is written yet. */
export const exampleLike = ({ templateId, style, language: own }: SignatureConfig, language: string): SignatureConfig => ({ ...shownConfig(sampleConfig(), SAMPLE_FIELDS, language), templateId, style, language: own });

/** Addresses and numbers that nobody else has. They give the example away. */
const UNMISTAKABLE: readonly FieldPath[] = ["details.email", "details.phone", "details.website", "details.photoUrl", "details.logoUrl", "cta.url", "meeting.url", "banner.imageUrl", "banner.linkUrl"];

/**
 * What belongs to the example in a signature from storage or from a file: the fields that are noted there, and those
 * that give themselves away. The classic design only notes the words, and a file notes nothing.
 */
export const sampleFieldsOf = (config: SignatureConfig, noted?: unknown): FieldPath[] =>
  SAMPLE_FIELDS.filter((path) => (Array.isArray(noted) && noted.includes(path)) || (UNMISTAKABLE.includes(path) && SEEDS.includes(readField(config, path))));

/** True for the example of either version, as long as nobody has changed it. */
export const isUntouched = (config: SignatureConfig): boolean => {
  const text = JSON.stringify(config);
  return [sampleConfig(), formerSample()].some((sample) => JSON.stringify(normalizeConfig(sample)) === text);
};

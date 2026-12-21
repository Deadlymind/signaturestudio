import { rtl, t } from "@/i18n";
import { createDefaultConfig, SAMPLE_BANNER } from "./defaults";
import type { SignatureConfig } from "./types";

// Only these fields from a newly created example may follow the UI language.
// A symbol keeps draft provenance in undo snapshots and out of exported JSON.
export const sampleKeys = Symbol("sampleKeys");
export type WorkingConfig = SignatureConfig & { [sampleKeys]?: readonly string[] };
const fields = [
  "details.fullName", "details.jobTitle", "details.company", "details.address",
  "whatsapp.message", "whatsapp.label", "cta.text", "meeting.text",
  "banner.alt", "banner.imageUrl", "disclaimer.text", "style.alignment",
];
const original = createDefaultConfig();

export function freshSample(config = createDefaultConfig()): WorkingConfig {
  return { ...config, [sampleKeys]: fields };
}

export function restoreSample(config: SignatureConfig, keys: unknown): WorkingConfig {
  if (!Array.isArray(keys)) return config;
  return { ...config, [sampleKeys]: fields.filter((key) => keys.includes(key)) };
}

export function displayConfig(config: WorkingConfig, lang: string): SignatureConfig {
  const { [sampleKeys]: keys, ...data } = config;
  if (!keys?.length || lang === "en") return data;
  const text = (key: string, value: string, seed: string) =>
    keys.includes(key) && value === seed ? t(seed) : value;
  const { details, whatsapp, cta, meeting, banner, disclaimer } = data;
  return {
    ...data,
    style: rtl() && keys.includes("style.alignment") && data.style.alignment === original.style.alignment
      ? { ...data.style, alignment: "right" }
      : data.style,
    details: {
      ...details,
      fullName: text("details.fullName", details.fullName, original.details.fullName),
      jobTitle: text("details.jobTitle", details.jobTitle, original.details.jobTitle),
      company: text("details.company", details.company, original.details.company),
      address: text("details.address", details.address, original.details.address),
    },
    whatsapp: {
      ...whatsapp,
      label: text("whatsapp.label", whatsapp.label, original.whatsapp.label),
      message: text("whatsapp.message", whatsapp.message, original.whatsapp.message),
    },
    cta: { ...cta, text: text("cta.text", cta.text, original.cta.text) },
    meeting: { ...meeting, text: text("meeting.text", meeting.text, original.meeting.text) },
    disclaimer: { ...disclaimer, text: text("disclaimer.text", disclaimer.text, original.disclaimer.text) },
    banner: {
      ...banner,
      alt: text("banner.alt", banner.alt, original.banner.alt),
      // The bundled campaign has a rendered PNG for each supported script.
      imageUrl: keys.includes("banner.imageUrl") && banner.imageUrl === SAMPLE_BANNER
        ? SAMPLE_BANNER.replace("banner-en.png", `banner-${lang}.png`)
        : banner.imageUrl,
    },
  };
}

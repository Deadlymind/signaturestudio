// One way to read and write a text of the signature, wherever it is kept.
import type { FieldPath, SignatureConfig, Variant } from "./types";

type Shelf = Record<string, Record<string, string>>;

export function readField(config: SignatureConfig, path: FieldPath): string {
  const [part, key] = path.split(".");
  return (config as unknown as Shelf)[part][key];
}

export function writeField(config: SignatureConfig, path: FieldPath, value: string): SignatureConfig {
  if (readField(config, path) === value) return config;
  const [part, key] = path.split(".");
  return { ...config, [part]: { ...(config as unknown as Shelf)[part], [key]: value } };
}

export function writeFields(config: SignatureConfig, values: Partial<Record<FieldPath, string>>): SignatureConfig {
  return (Object.entries(values) as [FieldPath, string][]).reduce((now, [path, value]) => writeField(now, path, value), config);
}

/** What may read differently in another language. Phone numbers and pictures of people stay the same. */
export const VARIANT_FIELDS = [
  "details.fullName",
  "details.pronouns",
  "details.jobTitle",
  "details.department",
  "details.company",
  "details.address",
  "details.website",
  "whatsapp.label",
  "whatsapp.message",
  "cta.text",
  "cta.url",
  "meeting.text",
  "meeting.url",
  "banner.imageUrl",
  "banner.linkUrl",
  "banner.alt",
  "disclaimer.text",
] as const satisfies readonly FieldPath[];

export const variesByLanguage = (path: FieldPath): boolean => (VARIANT_FIELDS as readonly FieldPath[]).includes(path);

export const variantOf = (config: SignatureConfig, language: string): Variant | undefined => config.variants.find((one) => one.language === language);

/** The signature as it reads in one of its languages. Texts without a version of their own stay as they are. */
export function inLanguage(config: SignatureConfig, language: string): SignatureConfig {
  const variant = language ? variantOf(config, language) : undefined;
  if (!variant) return config;
  const texts = Object.fromEntries(Object.entries(variant.texts).filter(([, text]) => text?.trim())) as Partial<Record<FieldPath, string>>;
  return { ...writeFields(config, texts), language };
}

/** What is really written in one of the languages, which may be nothing. */
export function readIn(config: SignatureConfig, language: string, path: FieldPath): string {
  const variant = variesByLanguage(path) ? variantOf(config, language) : undefined;
  return variant ? (variant.texts[path] ?? "") : readField(config, path);
}

/** Writes a text into one of the languages. Without a language it is the text of the signature itself. */
export function writeIn(config: SignatureConfig, language: string, path: FieldPath, value: string): SignatureConfig {
  if (!language || !variesByLanguage(path) || !variantOf(config, language)) return writeField(config, path, value);
  return { ...config, variants: config.variants.map((one) => (one.language === language ? { ...one, texts: { ...one.texts, [path]: value } } : one)) };
}

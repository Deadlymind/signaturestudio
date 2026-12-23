import type { TemplateCategory, TemplateId } from "./types";

/** Typefaces that are on nearly every computer and phone. Mail programs do not load others. */
export const FONT_OPTIONS: readonly { label: string; value: string }[] = [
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

/** Inks that can be read on white paper and after a mail program has turned the page dark. */
export const INKS: readonly { name: string; value: string }[] = [
  { name: "Airmail blue", value: "#1C55B0" },
  { name: "Postbox red", value: "#B3261E" },
  { name: "Bottle green", value: "#0F6B5C" },
  { name: "Violet", value: "#7A3E9D" },
  { name: "Copper", value: "#9A4B00" },
  { name: "Raspberry", value: "#A8326E" },
  { name: "Petrol", value: "#005F7F" },
  { name: "Navy", value: "#13284B" },
];

export interface Layout {
  id: TemplateId;
  name: string;
  category: TemplateCategory;
  description: string;
  usesPhoto: boolean;
  usesLogo: boolean;
}

export const LAYOUTS: readonly Layout[] = [
  { id: "classic", name: "Classic", category: "corporate", description: "Photo and logo beside your details, with a line in your colour between them.", usesPhoto: true, usesLogo: true },
  { id: "modern", name: "Modern", category: "modern", description: "A large name in your colour, a short rule, one line for each way to reach you.", usesPhoto: true, usesLogo: false },
  { id: "minimal", name: "Minimal", category: "minimalist", description: "Words only. Nothing to load, nothing to block.", usesPhoto: false, usesLogo: false },
  { id: "corporate", name: "Corporate", category: "corporate", description: "The logo first, then two columns of details under a rule.", usesPhoto: false, usesLogo: true },
  { id: "centered", name: "Centered", category: "modern", description: "Everything on one axis, for people who sign as themselves.", usesPhoto: true, usesLogo: false },
  { id: "executive", name: "Executive", category: "corporate", description: "A block in your colour carries the logo, the details stand beside it.", usesPhoto: false, usesLogo: true },
  { id: "accent-bar", name: "Accent Bar", category: "modern", description: "A bar in your colour across the top, the logo at the far end.", usesPhoto: true, usesLogo: true },
  { id: "card", name: "Card", category: "modern", description: "A tinted card that keeps the signature together.", usesPhoto: true, usesLogo: false },
  { id: "split", name: "Split", category: "minimalist", description: "Who you are on one side, how to reach you on the other.", usesPhoto: false, usesLogo: false },
  { id: "compact", name: "Compact", category: "minimalist", description: "Two lines, for replies and for colleagues.", usesPhoto: false, usesLogo: false },
];

export const layoutOf = (id: TemplateId): Layout => LAYOUTS.find((layout) => layout.id === id) ?? LAYOUTS[0];

export const LAYOUT_GROUPS: readonly { id: TemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "corporate", label: "Corporate" },
  { id: "minimalist", label: "Minimalist" },
  { id: "modern", label: "Modern" },
];

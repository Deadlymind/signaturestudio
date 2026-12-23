// The parts of a safe signature. The code beside each one is cut out of the HTML that is really copied.
import { tokens } from "@/engine/html";

export interface Part {
  id: string;
  name: string;
  why: string;
  /** What it is on the drawing. */
  marks: string;
  /** Finds the piece of code that shows it. */
  code: (html: string) => string;
}

const tag = (html: string, passes: (name: string, attrs: Record<string, string>) => boolean): Record<string, string> | undefined => {
  for (const token of tokens(html)) if (token.kind === "open" && passes(token.tag, token.attrs)) return token.attrs;
  return undefined;
};
const style = (attrs: Record<string, string> | undefined, names: RegExp): string =>
  (attrs?.style ?? "")
    .split(";")
    .filter((rule) => names.test(rule))
    .join("; ");

export const PARTS: readonly Part[] = [
  {
    id: "table",
    name: "Tables hold it together",
    why: "Outlook for Windows draws letters with Word, and Word knows nothing of modern layouts. It knows tables. So every column here is a cell, and screen readers are told to ignore that.",
    marks: "whole",
    code: (html) => /<table[^>]*?role="presentation"/.exec(html)?.[0].concat(" …>") ?? "",
  },
  {
    id: "width",
    name: "Pictures say their width twice",
    why: "Once as an attribute for Outlook, once as a style for everybody else. Without the first, a large photo would push the whole letter apart.",
    marks: "[data-part=photo]",
    code: (html) => {
      const attrs = tag(html, (name, one) => name === "img" && Boolean(one.height));
      return attrs ? `<img … width="${attrs.width}" height="${attrs.height}" style="${style(attrs, /width|height/)}">` : "";
    },
  },
  {
    id: "alt",
    name: "Every picture can speak",
    why: "Many programs hold pictures back until the reader agrees. Until then these words stand in their place, and screen readers say them aloud.",
    marks: "[data-part=logo]",
    code: (html) => {
      const attrs = tag(html, (name, one) => name === "img" && !one.height);
      return attrs ? `<img … alt="${attrs.alt}">` : "";
    },
  },
  {
    id: "line",
    name: "The line is no picture",
    why: "It is the edge of a cell. Nothing has to be loaded, nothing can be blocked, and it keeps its colour in the dark.",
    marks: "[data-part=divider]",
    code: (html) => {
      const attrs = tag(html, (name, one) => name === "td" && /border-(left|right):/.test(one.style ?? ""));
      return attrs ? `<td style="${style(attrs, /border/)}">` : "";
    },
  },
  {
    id: "type",
    name: "Every line brings its own type",
    why: "A style sheet gets lost when a signature is pasted, and Outlook hands no typeface down into a table. So size, colour and typeface stand on each line, and only typefaces that nearly every computer has.",
    marks: "[data-field='details.fullName']",
    code: (html) => {
      const attrs = tag(html, (name, one) => name === "td" && /font-weight:bold/.test(one.style ?? ""));
      return attrs ? `<td style="${style(attrs, /font-family|font-size|line-height|^color/)}">` : "";
    },
  },
  {
    id: "link",
    name: "Numbers can be tapped",
    why: "Spaces, brackets and a stray zero are gone from the link, but not from what you read. Addresses are checked first, and nothing but web, mail and phone links gets through.",
    marks: "[data-field='details.phone']",
    code: (html) => {
      const attrs = tag(html, (name, one) => name === "a" && (one.href ?? "").startsWith("tel:"));
      return attrs ? `<a href="${attrs.href}">` : "";
    },
  },
];

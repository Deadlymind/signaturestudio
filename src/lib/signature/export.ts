import { normalizeConfig } from "./defaults";
import { locale, t } from "@/i18n";
import { displayConfig, freshSample } from "./sample";
import { renderDocument } from "./render";
import type { SignatureConfig } from "./types";

/**
 * Copy rendered rich HTML so it pastes as a formatted signature.
 * Strategy 1: async Clipboard API with text/html + text/plain (Chrome, Edge, Safari, Firefox 127+).
 * Strategy 2: render into an off-screen contenteditable element, select it and execCommand("copy").
 *            This is what makes copying work in older browsers and non-secure contexts.
 */
export async function copyRichHtml(html: string, plain: string): Promise<void> {
  if (typeof window !== "undefined" && window.isSecureContext && "ClipboardItem" in window && navigator.clipboard?.write) {
    try {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" }),
      });
      await navigator.clipboard.write([item]);
      return;
    } catch {
      // fall through to the selection-based fallback
    }
  }
  copyViaSelection(html);
}

function copyViaSelection(html: string) {
  const container = document.createElement("div");
  container.setAttribute("contenteditable", "true");
  container.setAttribute("aria-hidden", "true");
  // `all: initial` first (it resets every other property), so app styles are not copied along.
  container.style.all = "initial";
  Object.assign(container.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    pointerEvents: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  container.innerHTML = html;
  document.body.appendChild(container);

  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(container);
  selection?.removeAllRanges();
  selection?.addRange(range);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    selection?.removeAllRanges();
    container.remove();
  }
  if (!ok) throw new Error("Copy command was rejected by the browser");
}

export async function copyText(text: string): Promise<void> {
  if (typeof window !== "undefined" && window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through
    }
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  Object.assign(ta.style, { position: "fixed", left: "-10000px", top: "0" });
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    ta.remove();
  }
  if (!ok) throw new Error("Copy command was rejected by the browser");
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugify(value: string, fallback = "signature"): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || fallback;
}

// Keep the conventional English slug for Latin names. A user may still enter
// another script in the English UI, so never discard the non-Latin part.
function fileStem(value: string, fallback = ""): string {
  if (locale() === "en" && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(value)) {
    return slugify(value);
  }
  const slug = value.normalize("NFC").toLocaleLowerCase(locale())
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  return Array.from(slug).slice(0, 60).join("").replace(/-+$/, "") || fallback;
}

export function downloadSignatureHtml(html: string, name: string) {
  const title = name ? t("{name} signature", { name }) : t("Email signature");
  const stem = [fileStem(name), fileStem(t("Email signature"))].filter(Boolean).join("-");
  downloadFile(`${stem}.html`, renderDocument(html, { title, padding: 16 }), "text/html");
}

export interface ConfigFile {
  app: "SignatureStudio";
  version: 1;
  exportedAt: string;
  name: string;
  config: SignatureConfig;
}

export function exportConfig(config: SignatureConfig, name: string) {
  const file: ConfigFile = {
    app: "SignatureStudio",
    version: 1,
    exportedAt: new Date().toISOString(),
    name,
    config,
  };
  downloadFile(`${fileStem(name, fileStem(t("Email signature")))}.signature.json`, JSON.stringify(file, null, 2), "application/json");
}

/** Parse an exported file (or a bare config object). Throws a readable error on bad input. */
export function parseConfigFile(text: string): { name: string; config: SignatureConfig } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (typeof data !== "object" || data === null) throw new Error("This file does not contain a signature configuration.");
  const obj = data as Record<string, unknown>;
  const raw = "config" in obj ? obj.config : obj;
  if (typeof raw !== "object" || raw === null || !("details" in raw || "style" in raw)) {
    throw new Error("This file does not contain a SignatureStudio configuration.");
  }
  const config = normalizeConfig(raw, displayConfig(freshSample(), locale()));
  const name = typeof obj.name === "string" && obj.name.trim() ? obj.name.trim().slice(0, 80) : config.details.fullName || t("Imported signature");
  return { name, config };
}

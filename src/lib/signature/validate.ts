import { NETWORKS } from "./constants";
import { locale, t } from "@/i18n";
import { safeLink } from "./render";
import type { SignatureConfig } from "./types";

export interface Issue {
  level: "error" | "warning" | "info";
  field: string;
  message: string;
}

/** Gmail rejects signatures longer than this many characters. */
export const GMAIL_SIGNATURE_LIMIT = 10_000;

function checkImage(url: string, field: string, label: string, issues: Issue[]) {
  const v = url.trim();
  if (!v) return;
  if (/^data:/i.test(v)) {
    issues.push({ level: "error", field, message: `${label}: embedded base64 images are stripped by Gmail and Outlook. Host the image and paste its https:// URL.` });
    return;
  }
  if (/^(file:|[a-z]:\\|\/)/i.test(v) || !/^[a-z]+:\/\//i.test(v)) {
    issues.push({ level: "error", field, message: `${label}: must be a public absolute URL (https://…). Local files cannot be seen by recipients.` });
    return;
  }
  if (/^http:\/\//i.test(v)) {
    issues.push({ level: "warning", field, message: `${label}: uses http://. Many clients block insecure images — use https://.` });
  } else if (!/^https:\/\//i.test(v)) {
    issues.push({ level: "error", field, message: `${label}: only https:// image URLs are supported.` });
  }
  if (/\.svg(\?|#|$)/i.test(v)) {
    issues.push({ level: "warning", field, message: `${label}: SVG images are blocked by Gmail and Outlook. Use PNG or JPG.` });
  } else if (/\.webp(\?|#|$)/i.test(v)) {
    issues.push({ level: "warning", field, message: `${label}: WebP is not supported by Outlook desktop. Use PNG or JPG.` });
  }
  if (/drive\.google\.com|dropbox\.com\/s\//i.test(v)) {
    issues.push({ level: "warning", field, message: `${label}: file-sharing links usually point to a web page, not the raw image. Use a direct image URL.` });
  }
}

export function analyzeConfig(c: SignatureConfig, htmlLength?: number): Issue[] {
  const issues: Issue[] = [];
  const d = c.details;

  if (!d.fullName.trim()) issues.push({ level: "warning", field: "fullName", message: "Add your full name." });
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) {
    issues.push({ level: "warning", field: "email", message: "The email address does not look valid." });
  }
  if (d.website.trim() && !safeLink(d.website)) {
    issues.push({ level: "warning", field: "website", message: "The website URL is not valid and will be omitted." });
  }

  checkImage(d.photoUrl, "photoUrl", "Profile photo", issues);
  checkImage(d.logoUrl, "logoUrl", "Company logo", issues);
  if (c.banner.enabled) {
    if (!c.banner.imageUrl.trim()) issues.push({ level: "warning", field: "banner", message: "Promotional banner is on but has no image URL." });
    checkImage(c.banner.imageUrl, "banner", "Banner image", issues);
  }

  for (const s of c.socials) {
    if (!s.enabled) continue;
    if (!s.url.trim()) issues.push({ level: "info", field: `social-${s.network}`, message: `${NETWORKS[s.network].label} is enabled but has no URL, so it is hidden.` });
    else if (!safeLink(s.url)) issues.push({ level: "warning", field: `social-${s.network}`, message: `${NETWORKS[s.network].label} URL is not valid.` });
  }

  if (c.cta.enabled && !safeLink(c.cta.url)) issues.push({ level: "warning", field: "cta", message: "Call-to-action button needs a valid link — it is hidden until then." });
  if (c.meeting.enabled && !safeLink(c.meeting.url)) issues.push({ level: "warning", field: "meeting", message: "Meeting booking link is not valid — it is hidden until then." });
  const wa = c.whatsapp.number
    .replace(/^(\s*\+[\d\s]*)\(0\)/, "$1")
    .replace(/\D/g, "")
    .replace(/^00/, "");
  if (c.whatsapp.enabled && (wa.length < 7 || wa.startsWith("0"))) {
    issues.push({ level: "warning", field: "whatsapp", message: "WhatsApp needs a full number in international format (country code, no leading zeros)." });
  }

  if (htmlLength !== undefined && htmlLength > GMAIL_SIGNATURE_LIMIT) {
    issues.push({
      level: "warning",
      field: "size",
      message: t("Signature HTML is {size} characters. Gmail rejects signatures over {limit}. Disable a few sections or social icons.", {
        size: htmlLength.toLocaleString(locale()),
        limit: GMAIL_SIGNATURE_LIMIT.toLocaleString(locale()),
      }),
    });
  }
  return issues.map((issue) => issue.field === "size" ? issue : { ...issue, message: t(issue.message) });
}

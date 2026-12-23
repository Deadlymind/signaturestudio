// Addresses. Whatever somebody types, only what a mail program may open ends up in a signature.

/** The address of this app. The pictures of its examples are here, for looking only: no letter ever loads anything from us. */
export const HOME = "https://signaturestudio.deadlymind.com";
export const isOurs = (address: string): boolean => /^\s*(?:https?:)?\/\/signaturestudio\.deadlymind\.com(?:[/:?#]|\s*$)/i.test(address);

/** Where an address leads, or "" when it leads nowhere or somewhere it should not. */
export function safeLink(raw: string): string {
  let url = raw.trim();
  if (!url) return "";
  if (/^(mailto|tel):/i.test(url)) return /^(mailto|tel):$/i.test(url) ? "" : quiet(url);
  if (/^https?:/i.test(url)) url = url.replace(/^(https?):\/*/i, "$1://");
  else if (/^[a-z][a-z0-9+.-]*:(?!\d+(\/|$))/i.test(url)) return ""; // javascript:, data:, file: and the like, but not a port
  else if (url.startsWith("//")) url = `https:${url}`;
  else if (/^[^\s/@]+\.[^\s/]+/.test(url)) url = `https://${url}`;
  else return "";
  try {
    const parsed = new URL(url);
    // "https://company" and "https://.com" open nothing.
    if (!/^(localhost|\[.+\]|[^.]+(\.[^.]+)+\.?)$/.test(parsed.hostname)) return "";
    // The browser writes names with accents the way every mail program understands them.
    return /[^\x21-\x7e]/.test(url) ? quiet(parsed.href) : quiet(url);
  } catch {
    return "";
  }
}

/** Letters that could end an attribute, or that a mail program would cut the address at. */
const quiet = (url: string): string => url.replace(/[\s"'<>\\^`{|}]/g, (letter) => `%${letter.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);

/** Pictures must be public. Anything else (data:, file:, a path on this computer) is dropped, and so are the pictures of this app. */
export function safeImage(raw: string): string {
  const url = raw.trim();
  return /^https?:\/\//i.test(url) && !isOurs(url) ? safeLink(url) : "";
}

/** The "(0)" in "+44 (0)20" is not dialled from abroad, and "00" is another way to write "+". */
const international = (number: string): string => number.replace(/^(\s*\(?\s*(?:\+|00)[\d\s./-]*\)?[\s./-]*)\(\s*0\s*\)/, "$1").replace(/^\s*\(?\s*00(?=[\s./-]*[1-9])/, "+");

/** "1-800-PIGEONS": such letters stand for the keys they are printed on. Words behind a whole number do not. */
const KEYS = "22233344455566677778889999";
const spelled = (phone: string): string =>
  /^[+\d\s().-]*\d[\s.-]+[A-Z]{4,}[\dA-Z\s-]*$/.test(phone) && phone.replace(/\D/g, "").length < 7 ? phone.replace(/[A-Z]/g, (letter) => KEYS[letter.charCodeAt(0) - 65]) : phone;

export function telHref(written: string): string {
  const phone = spelled(written.trim());
  // "ext. 12" is an extension, not more digits to dial.
  // The mark must not follow a letter: the "x" of "Fax 020 7946 0958" is not an extension.
  const mark = /(^|[^a-z])\s*(?:ext\.?|extension|x|#)\s*(?=\d)/i.exec(phone);
  const main = mark ? phone.slice(0, mark.index + mark[1].length) : phone;
  const extra = mark ? phone.slice(mark.index + mark[0].length) : undefined;
  let digits = international(main)
    .replace(/[^\d+]/g, "")
    .replace(/(?!^)\+.*$/, ""); // a second "+" starts a second number
  // No number has more than 15 digits: "A, B" without "+" keeps the first.
  if (digits.replace("+", "").length > 15) digits = main.split(/[/,;|]|\bor\b/i)[0].replace(/[^\d+]/g, "");
  if (!/\d/.test(digits)) return "";
  const extension = extra?.match(/^\d+/)?.[0];
  return `tel:${digits}${extension ? `;ext=${extension}` : ""}`;
}

/** The number as WhatsApp wants it: the country code first, no "(0)", no "00". */
export const whatsappDigits = (number: string): string => international(number).replace(/\D/g, "");

export function whatsappHref(number: string, message: string): string {
  const digits = whatsappDigits(number);
  if (!digits) return "";
  return `https://wa.me/${digits}${message.trim() ? `?text=${encodeURIComponent(message.trim()).replace(/'/g, "%27")}` : ""}`;
}

export function mailHref(email: string): string {
  const address = email.trim().replace(/[\s"<>]/g, "");
  // A question mark or "&" would start a subject or a copy.
  return address ? `mailto:${encodeURIComponent(address).replace(/%40/g, "@").replace(/%2B/g, "+").replace(/'/g, "%27")}` : "";
}

export const isEmail = (text: string): boolean => /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:.]{2,}$/.test(text.trim());

/** How an address is written for people. */
export const displayUrl = (url: string): string =>
  url
    .trim()
    .replace(/^https?:\/*/i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");

export const hostOf = (url: string): string => {
  try {
    return new URL(safeLink(url)).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export const mapHref = (address: string): string => `https://maps.google.com/?q=${encodeURIComponent(address.trim()).replace(/'/g, "%27")}`;

export function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

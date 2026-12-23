// What a careful colleague would look at before a signature goes out. Every answer is worked out
// from the finished HTML, and wherever the answer is clear there is a fix that can be undone.
import { locale, plural, t } from "@/i18n";
import { nearest } from "./colour";
import { contrastOn, type Pair, pairsOf, type Stage, STAGES } from "./dark";
import { inLanguage, readField, writeField } from "./fields";
import { linesIn, stylesOf, tokens } from "./html";
import { displayUrl, isEmail, isOurs, safeImage, safeLink, telHref, whatsappDigits } from "./links";
import { layoutOf } from "./looks";
import { fitsNetwork, ICON_HOST, NETWORKS, socialHref } from "./networks";
import { renderPlainText, renderSignature, today as todayNow } from "./render";
import { isPersonal, isSampleProfile, stillSample } from "./sample";
import type { FieldPath, PictureKind, SignatureConfig } from "./types";

export type CheckId = "details" | "links" | "pictures" | "alt" | "contrast" | "size" | "length";
/** stop: it will not arrive as shown. warn: look at it. note: good to know. */
export type Level = "good" | "note" | "warn" | "stop";
export type Target = FieldPath | "socials" | "style.accentColor" | "style.textColor" | "style.mutedColor" | "style.photoSize";

export interface Fix {
  label: string;
  apply: (config: SignatureConfig) => SignatureConfig;
}
export interface Finding {
  id: string;
  level: Exclude<Level, "good">;
  text: string;
  /** Where to go when there is no fix, or besides it. */
  target?: Target;
  fix?: Fix;
}
export interface Check {
  id: CheckId;
  name: string;
  level: Level;
  /** What was measured, in a few words. */
  value: string;
  findings: Finding[];
}

/** The real size of a picture, or that nobody could load it. */
export type Natural = { width: number; height: number } | "missing";

export interface Look {
  config: SignatureConfig;
  sample?: readonly FieldPath[];
  language?: string;
  today?: string;
  /** What is known about pictures, by address. */
  natural?: Readonly<Record<string, Natural | undefined>>;
  /** How many pixels it is too wide for a phone, measured on the page. */
  tooWide?: number;
}

/** Gmail refuses a signature with more letters than this, counting its HTML. */
export const GMAIL_LIMIT = 10_000;
/** What WCAG 2 asks of text in this size. */
const LEAST = 4.5;

const number = (n: number, digits = 0): string => n.toLocaleString(locale(), { maximumFractionDigits: digits });
/** Rounded down, so that 4.49 is never called 4.5. */
const contrast = (ratio: number): string => number(Math.floor(ratio * 10) / 10, 1);
const worst = (findings: readonly Finding[]): Level => (["stop", "warn", "note"] as const).find((level) => findings.some((one) => one.level === level)) ?? "good";

const switchOff = (group: "cta" | "meeting" | "whatsapp" | "banner"): Fix => ({ label: t("Switch it off"), apply: (config) => ({ ...config, [group]: { ...config[group], enabled: false } }) });
const secure = (path: FieldPath): Fix => ({ label: t("Use https"), apply: (config) => writeField(config, path, readField(config, path).trim().replace(/^http:/i, "https:")) });

/* --------------------------------------------------------------- details */

const PERSONAL: readonly [FieldPath, string][] = [
  ["details.fullName", "name"],
  ["details.jobTitle", "job title"],
  ["details.company", "company"],
  ["details.email", "email"],
  ["details.phone", "phone"],
  ["details.website", "website"],
  ["details.address", "address"],
];
/** Nobody has written a line of their own yet. After the first one, a stranger's number must not go out unseen. */
const onlyLooking = ({ config, sample = [] }: Look): boolean => {
  const left = stillSample(config, sample);
  return PERSONAL.every(([path]) => left.includes(path));
};

function details({ config, sample = [] }: Look, plain: string): Check {
  const findings: Finding[] = [];
  if (!config.details.fullName.trim()) findings.push({ id: "name", level: "warn", text: t("The name is missing."), target: "details.fullName" });
  const left = stillSample(config, sample).filter(isPersonal);
  const shown = PERSONAL.filter(([path]) => left.includes(path));
  if (shown.length) {
    const all = onlyLooking({ config, sample });
    findings.push({
      id: "sample",
      // Somebody who has begun must not send a stranger's number. Somebody who is only looking may look.
      level: all ? "note" : "warn",
      text: all ? t("This is the example. Write your own lines over it.") : t("Still from the example: {list}.", { list: shown.map(([, name]) => t(name)).join(", ") }),
      target: shown[0][0],
      fix: { label: t("Clear them"), apply: (now) => left.reduce((next, path) => writeField(next, path, ""), now) },
    });
  }
  if (!plain.trim()) findings.push({ id: "empty", level: "stop", text: t("The signature is empty."), target: "details.fullName" });
  return { id: "details", name: t("Details"), level: worst(findings), value: shown.length ? t("Example") : findings.length ? t("Incomplete") : t("Yours"), findings };
}

/* ----------------------------------------------------------------- links */

function links({ config, sample = [] }: Look, html: string): Check {
  const { details: d, cta, meeting, whatsapp, banner } = config;
  const findings: Finding[] = [];
  const add = (id: string, level: Finding["level"], text: string, target?: Target, fix?: Fix) => findings.push({ id, level, text, target, fix });
  if (!onlyLooking({ config, sample })) {
    const left = stillSample(config, sample);
    const strangers = config.socials.filter((one) => one.enabled && isSampleProfile(one.url));
    if (strangers.length) {
      const list = strangers.map((one) => NETWORKS[one.network].label).join(", ");
      add("socials-example", "warn", t("These networks lead to the pages of the example: {list}.", { list }), "socials", {
        label: t("Take them out"),
        apply: (now) => ({ ...now, socials: now.socials.map((one) => (isSampleProfile(one.url) ? { ...one, url: "", enabled: false } : one)) }),
      });
    }
    for (const [group, path, name] of [["cta", "cta.url", "Button"], ["meeting", "meeting.url", "Meeting button"], ["banner", "banner.linkUrl", "Banner"]] as const) {
      if (config[group].enabled && left.includes(path)) add(`${group}-link-example`, "warn", t("{what}: it still leads to the example.", { what: t(name) }), path, switchOff(group));
    }
  }
  const insecure = (path: FieldPath, what: string) => {
    if (/^\s*http:/i.test(readField(config, path)) && safeLink(readField(config, path))) add(`http-${path}`, "note", t("{what}: the address begins with http. Most sites answer to https as well.", { what }), path, secure(path));
  };
  if (d.email.trim() && !isEmail(d.email)) add("email", "warn", t("The email address does not look complete."), "details.email");
  if (d.website.trim() && !safeLink(d.website)) add("website", "warn", t("The website is no address, so it is left out."), "details.website");
  for (const path of ["details.phone", "details.mobile"] as const) {
    if (readField(config, path).trim() && !telHref(readField(config, path))) add(path, "warn", t("“{text}” has no digits to dial.", { text: readField(config, path).trim() }), path);
  }
  insecure("details.website", t("Website"));
  if (d.logoLinkUrl.trim() && !safeLink(d.logoLinkUrl)) add("logoLink", "warn", t("The logo link is no address. The logo leads to the website instead."), "details.logoLinkUrl");
  for (const one of config.socials.filter((entry) => entry.enabled)) {
    const { label } = NETWORKS[one.network];
    const off: Fix = { label: t("Switch it off"), apply: (now) => ({ ...now, socials: now.socials.map((entry) => (entry.network === one.network ? { ...entry, enabled: false } : entry)) }) };
    const href = socialHref(one.network, one.url);
    if (!one.url.trim()) add(`social-${one.network}`, "note", t("{network} is switched on but has no address, so it is left out.", { network: label }), "socials", off);
    else if (!href) add(`social-${one.network}`, "warn", t("The address for {network} leads nowhere, so it is left out.", { network: label }), "socials", off);
    else if (!fitsNetwork(one.network, href)) add(`social-${one.network}`, "warn", t("The address for {network} leads to {host}.", { network: label, host: displayUrl(href).split("/")[0] }), "socials");
  }
  for (const [group, value] of [["cta", cta], ["meeting", meeting]] as const) {
    if (!value.enabled) continue;
    const name = group === "cta" ? t("Button") : t("Meeting button");
    if (!value.text.trim()) add(`${group}-text`, "warn", t("{what}: it has no words, so it is left out.", { what: name }), `${group}.text`, switchOff(group));
    else if (!safeLink(value.url)) add(`${group}-url`, "warn", t("{what}: it needs an address to lead to, so it is left out.", { what: name }), `${group}.url`, switchOff(group));
    else insecure(`${group}.url`, name);
  }
  if (whatsapp.enabled) {
    const digits = whatsappDigits(whatsapp.number);
    if (digits.length < 7 || digits.startsWith("0")) add("whatsapp", "warn", t("WhatsApp needs the whole number with its country code, such as +44."), "whatsapp.number", digits ? undefined : switchOff("whatsapp"));
  }
  if (banner.enabled && banner.linkUrl.trim() && !safeLink(banner.linkUrl)) add("banner-link", "warn", t("The link of the banner is no address, so the banner leads nowhere."), "banner.linkUrl");
  const count = html.match(/<a href=/g)?.length ?? 0;
  if (!count && !findings.length) add("none", "note", t("Nobody can click anything. A phone number or an address helps."), "details.email");
  return { id: "links", name: t("Links"), level: worst(findings), value: plural(count, "{count} link", "{count} links"), findings };
}

/* -------------------------------------------------------------- pictures */

const PICTURES: readonly { kind: PictureKind; path: "details.photoUrl" | "details.logoUrl" | "banner.imageUrl"; name: string }[] = [
  { kind: "photo", path: "details.photoUrl", name: "Photo" },
  { kind: "logo", path: "details.logoUrl", name: "Logo" },
  { kind: "banner", path: "banner.imageUrl", name: "Banner" },
];

/** What is wrong with the address of a picture before anybody tries to load it. `what` is the name of the picture. */
function addressFault(raw: string, what: string): { level: "stop" | "warn"; text: string } | null {
  const url = raw.trim();
  if (!url) return null;
  if (/^data:/i.test(url)) return { level: "stop", text: t("{what}: the picture itself is written into the address. Gmail and Outlook remove such pictures.", { what }) };
  if (!safeImage(url)) return { level: "stop", text: t("{what}: this is no public address. It has to begin with https://.", { what }) };
  if (/^http:/i.test(url)) return { level: "warn", text: t("{what}: the address begins with http. Many programs block such pictures.", { what }) };
  if (/\.svg([?#]|$)/i.test(url)) return { level: "warn", text: t("{what}: Gmail and Outlook show no SVG. Use PNG or JPG.", { what }) };
  if (/\.webp([?#]|$)/i.test(url)) return { level: "warn", text: t("{what}: Outlook for Windows may not show WebP. Use PNG or JPG.", { what }) };
  if (/drive\.google\.com|dropbox\.com\/s|1drv\.ms|sharepoint\.com/i.test(url)) return { level: "warn", text: t("{what}: a link for sharing usually opens a page around the picture, not the picture.", { what }) };
  return null;
}

interface Shown {
  kind: PictureKind;
  width: number;
  alt: string;
}

/** The addresses of all small pictures in a signature, each one once. */
export const iconsIn = (html: string): string[] => [...new Set(tokens(html).flatMap((token) => (token.kind === "open" && token.tag === "img" && token.attrs.src?.startsWith(`https://${ICON_HOST}/`) ? [token.attrs.src] : [])))];

const inWords = (config: SignatureConfig): SignatureConfig => ({ ...config, style: { ...config.style, contactLabelStyle: config.style.contactLabelStyle === "icon" ? "letter" : config.style.contactLabelStyle, socialIconStyle: "text" } });

function pictures(look: Look, shown: readonly Shown[], all: number, icons: readonly string[]): Check {
  const { config, natural = {}, today = todayNow() } = look;
  const findings: Finding[] = [];
  let checked = 0;
  for (const { kind, path, name } of PICTURES) {
    const raw = readField(config, path);
    const layout = layoutOf(config.templateId);
    const wanted = kind === "photo" ? layout.usesPhoto || (config.templateId === "executive" && !safeImage(config.details.logoUrl)) : kind === "logo" ? layout.usesLogo || config.templateId === "centered" : config.banner.enabled;
    if (!wanted) continue;
    const what = t(name);
    const add = (id: string, level: Finding["level"], text: string, fix?: Fix) => findings.push({ id: `${kind}-${id}`, level, text, target: path, fix });
    const ours = isOurs(raw);
    if (ours || stillSample(config, look.sample ?? []).includes(path)) {
      // The pictures of the classic example are on other people's servers, so they would go out with every letter.
      const text = ours ? t("{what}: this one belongs to the example. It is left out when you copy.", { what }) : t("Still from the example: {list}.", { list: what });
      add("example", onlyLooking(look) ? "note" : "warn", text, { label: t("Remove it"), apply: (now) => writeField(now, path, "") });
      continue;
    }
    if (config.local[kind] && !safeImage(raw)) {
      add("local", "stop", t("{what}: it is only on this device. Put it online and enter its address, or it is left out.", { what }));
      continue;
    }
    const fault = addressFault(raw, what);
    if (fault) {
      add("address", fault.level, fault.text, /^\s*http:/i.test(raw) ? secure(path) : undefined);
      if (fault.level === "stop") continue;
    }
    if (kind === "banner") {
      const { until } = config.banner;
      const day = until && new Date(`${until}T12:00:00Z`).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
      if (!raw.trim()) {
        findings.push({ id: "banner-none", level: "warn", text: t("The banner is switched on but has no picture."), target: path, fix: switchOff("banner") });
        continue;
      }
      if (until && today > until) {
        findings.push({ id: "banner-ended", level: "note", text: t("The banner ended on {day} and is left out.", { day }), target: path, fix: switchOff("banner") });
        continue;
      }
    }
    const size = natural[safeImage(raw)];
    const place = shown.find((one) => one.kind === kind);
    if (size === "missing") add("missing", "stop", t("{what}: nobody can load it. Open the address in a new tab: it has to show the picture and nothing else.", { what }));
    if (!size || size === "missing" || !place) continue;
    checked += 1;
    const sharp = Math.floor(size.width / 2);
    if (size.width < place.width * 1.5) {
      const least = { photo: 40, logo: 40, banner: 200 }[kind];
      add(
        "soft",
        "warn",
        t("{what}: {real} px wide, shown at {width}. It looks soft on sharp screens; {double} px would be right.", { what, real: number(size.width), width: number(place.width), double: number(place.width * 2) }),
        sharp >= least ? { label: t("Show it at {width} px", { width: number(sharp) }), apply: (now) => resized(now, kind, sharp) } : undefined,
      );
    } else if (size.width > Math.max(900, place.width * 6)) {
      add("heavy", "note", t("{what}: {real} px wide, shown at {width}. A smaller file opens faster.", { what, real: number(size.width), width: number(place.width) }));
    }
    if (kind === "photo" && Math.abs(size.width / size.height - 1) > 0.03) add("shape", "warn", t("{what}: {width} by {height} px is not square, so it gets squeezed. Cut it to a square.", { what, width: number(size.width), height: number(size.height) }));
  }
  const lost = icons.filter((address) => natural[address] === "missing").length;
  if (lost) {
    findings.push({
      id: "icons",
      level: "warn",
      text: plural(lost, "{count} icon could not be loaded from {host}.", "{count} icons could not be loaded from {host}.", { host: ICON_HOST }),
      target: "style.accentColor",
      fix: { label: t("Use words instead"), apply: inWords },
    });
  }
  const gone = findings.filter((one) => one.level === "stop").length;
  const value = !all
    ? t(findings.some((one) => one.id.endsWith("-example")) ? "Example" : "None")
    : gone
      ? plural(gone, "{count} will be missing", "{count} will be missing")
      : checked && checked === shown.length && !findings.length
        ? plural(checked, "{count}, loads and is sharp", "{count}, all load and are sharp")
        : plural(all, "{count} picture", "{count} pictures");
  return { id: "pictures", name: t("Pictures"), level: worst(findings), value, findings };
}

const resized = (config: SignatureConfig, kind: PictureKind, width: number): SignatureConfig =>
  kind === "banner"
    ? { ...config, banner: { ...config.banner, width: Math.max(200, width) } }
    : { ...config, style: { ...config.style, [kind === "photo" ? "photoSize" : "logoWidth"]: Math.max(40, width) } };

function altTexts({ config }: Look, all: readonly string[]): Check {
  const findings: Finding[] = [];
  const silent = all.filter((text) => !text.trim()).length;
  if (silent) {
    const say = config.details.company.trim() || displayUrl(config.banner.linkUrl).split("/")[0];
    findings.push({
      id: "banner-alt",
      level: "warn",
      text: t("The banner says nothing when pictures are blocked."),
      target: "banner.alt",
      fix: say ? { label: t("Write “{text}”", { text: say }), apply: (now) => writeField(now, "banner.alt", say) } : undefined,
    });
  }
  if (config.details.logoUrl.trim() && all.length && !config.details.company.trim() && layoutOf(config.templateId).usesLogo) {
    findings.push({ id: "logo-alt", level: "note", text: t("The logo is only called “Logo” when pictures are blocked. Fill in the company."), target: "details.company" });
  }
  return { id: "alt", name: t("Alt texts"), level: worst(findings), value: !all.length ? t("None needed") : silent ? plural(silent, "{count} missing", "{count} missing") : t("Complete"), findings };
}

/* -------------------------------------------------------------- contrast */

const PLACES: readonly { key: "accentColor" | "textColor" | "mutedColor"; name: string }[] = [
  { key: "accentColor", name: "Your colour" },
  { key: "textColor", name: "The text colour" },
  { key: "mutedColor", name: "The quiet text colour" },
];

const least = (pairs: readonly Pair[], stages: readonly Stage[]): number => Math.min(21, ...pairs.flatMap((pair) => stages.map((stage) => contrastOn(pair, stage))));

function contrastCheck({ config, ...rest }: Look, pairs: readonly Pair[]): Check {
  const findings: Finding[] = [];
  for (const { key, name } of PLACES) {
    const colour = config.style[key];
    const mine = pairs.filter((pair) => pair.colour === colour || (key === "accentColor" && pair.ground === colour));
    if (!mine.length || findings.some((one) => one.id.endsWith(colour))) continue;
    const [light, dark] = [least(mine, ["light"]), least(mine, ["partial", "full"])];
    if (Math.min(light, dark) >= LEAST) continue;
    const passes = (candidate: string): boolean => {
      const next = { ...config, style: { ...config.style, [key]: candidate } };
      const now = pairsOf(renderSignature(next, { language: rest.language, today: rest.today })).filter((pair) => pair.colour === candidate || (key === "accentColor" && pair.ground === candidate));
      return least(now, STAGES) >= LEAST;
    };
    const better = nearest(colour, passes);
    findings.push({
      id: `contrast-${colour}`,
      level: light < LEAST ? "warn" : "note",
      text:
        light < LEAST
          ? t("{what} is hard to read on white: {ratio} to 1, and 4.5 is the least.", { what: t(name), ratio: contrast(light) })
          : t("{what} is hard to read once a program turns the page dark: {ratio} to 1, and 4.5 is the least.", { what: t(name), ratio: contrast(dark) }),
      target: `style.${key}`,
      fix: better && better !== colour ? { label: t("Use {colour}", { colour: better }), apply: (now) => ({ ...now, style: { ...now.style, [key]: better } }) } : undefined,
    });
  }
  return { id: "contrast", name: t("Contrast"), level: worst(findings), value: pairs.length ? t("At least {ratio} to 1", { ratio: contrast(least(pairs, STAGES)) }) : t("No text"), findings };
}

/* ------------------------------------------------------- size and length */

/** Ways to say the same with fewer letters of code, the least visible first. */
const LIGHTER: readonly { label: string; apply: (config: SignatureConfig) => SignatureConfig }[] = [
  { label: "Letters instead of small pictures", apply: (config) => ({ ...config, style: { ...config.style, contactLabelStyle: config.style.contactLabelStyle === "icon" ? "letter" : config.style.contactLabelStyle } }) },
  { label: "Networks as words", apply: inWords },
  { label: "Leave the notice out", apply: (config) => ({ ...inWords(config), disclaimer: { ...config.disclaimer, enabled: false } }) },
];

function sizeCheck({ config, language, today }: Look, html: string): Check {
  const findings: Finding[] = [];
  const { length } = html;
  if (length > GMAIL_LIMIT * 0.9) {
    const fix = LIGHTER.find((way) => renderSignature(way.apply(config), { language, today }).length <= GMAIL_LIMIT * 0.9);
    findings.push({
      id: "size",
      level: length > GMAIL_LIMIT ? "stop" : "note",
      text:
        length > GMAIL_LIMIT
          ? t("Gmail takes {limit} characters of HTML and this has {size}. Outlook and Apple Mail take more.", { limit: number(GMAIL_LIMIT), size: number(length) })
          : t("Close to the limit of Gmail: {size} of {limit} characters.", { limit: number(GMAIL_LIMIT), size: number(length) }),
      fix: fix && { label: t(fix.label), apply: fix.apply },
    });
  }
  return { id: "size", name: t("Size"), level: worst(findings), value: plural(length, "{count} character", "{count} characters"), findings };
}

function lengthCheck({ config, tooWide = 0 }: Look, html: string): Check {
  const findings: Finding[] = [];
  const notice = config.disclaimer.enabled ? config.disclaimer.text.trim() : "";
  const lines = linesIn(html) - (notice ? notice.split("\n").length : 0);
  if (lines > 10) findings.push({ id: "long", level: "note", text: t("{count} lines are more than many letters have. Leave out what nobody uses.", { count: number(lines) }) });
  if (notice.length > 600) findings.push({ id: "notice", level: "note", text: t("The notice has {count} letters and is added to every reply.", { count: number(notice.length) }), target: "disclaimer.text" });
  if (tooWide > 1) {
    const { photoSize, logoWidth } = config.style;
    const smaller = { photoSize: Math.min(photoSize, 64), logoWidth: Math.min(logoWidth, 90) };
    const layout = layoutOf(config.templateId);
    const helps = (layout.usesPhoto && photoSize > 64) || (layout.usesLogo && logoWidth > 90);
    findings.push({
      id: "wide",
      level: "warn",
      text: t("On a narrow phone it is {count} px too wide.", { count: number(Math.round(tooWide)) }),
      target: "style.photoSize",
      fix: helps ? { label: t("Make the pictures smaller"), apply: (now) => ({ ...now, style: { ...now.style, ...smaller } }) } : { label: t("Use the layout {name}", { name: t("Modern") }), apply: (now) => ({ ...now, templateId: "modern" }) },
    });
  }
  return { id: "length", name: t("Length"), level: worst(findings), value: tooWide > 1 ? t("Too wide for phones") : plural(lines, "{count} line", "{count} lines"), findings };
}

/* -------------------------------------------------------------- together */

export function examine(look: Look): Check[] {
  const options = { language: look.language, today: look.today };
  const config = inLanguage(look.config, look.config.language || look.language || "");
  const seen = { ...look, config };
  const html = renderSignature(config, options);
  const plain = renderPlainText(config, options);
  const images = tokens(html).flatMap((token) => (token.kind === "open" && token.tag === "img" ? [token.attrs] : []));
  const shown = images.flatMap((attrs): Shown[] => {
    const own = PICTURES.find(({ path }) => safeImage(readField(config, path)) === attrs.src);
    return own ? [{ kind: own.kind, width: Number.parseInt(stylesOf(attrs).width ?? attrs.width, 10), alt: attrs.alt ?? "" }] : [];
  });
  return [
    details(seen, plain),
    links(seen, html),
    pictures(seen, shown, images.length, iconsIn(html)),
    altTexts(seen, images.map((attrs) => attrs.alt ?? "")),
    contrastCheck(seen, pairsOf(html)),
    sizeCheck(seen, html),
    lengthCheck(seen, html),
  ];
}

export const findingsOf = (checks: readonly Check[]): Finding[] => checks.flatMap((check) => check.findings);

const isExample = ({ id }: Finding): boolean => id === "sample" || id.endsWith("-example");

/** Everything with a clear answer, in one step. Data of the example is not cleared without asking. */
export const fixAll = (findings: readonly Finding[]) => findings.filter((one) => one.fix && !isExample(one) && one.level !== "note");

/** Lines, links and pictures of the example in a signature that somebody has made their own. */
export const strangers = (findings: readonly Finding[]) => findings.filter((one) => one.level === "warn" && isExample(one));
/** What must not surprise anybody after pasting. */
export const surprises = (findings: readonly Finding[]) => findings.filter((one) => one.level === "stop" || strangers([one]).length > 0);
/** The same in one paragraph, for the message after copying. */
export const warningOf = (findings: readonly Finding[]): string => surprises(findings).map((one) => one.text).join(" ");

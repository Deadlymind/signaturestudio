import { describe, expect, it } from "vitest";
import { setDictionary } from "@/i18n";
import { type CheckId, examine, findingsOf, fixAll, GMAIL_LIMIT, iconsIn, type Look, surprises } from "./checks";
import { contrast, nearest, textOn } from "./colour";
import { darken, pairsOf } from "./dark";
import { writeField } from "./fields";
import { INKS, LAYOUTS } from "./looks";
import { renderSignature } from "./render";
import { LOGO, PHOTO, wren } from "./fixture";
import { SAMPLE_FIELDS, sampleConfig, shownConfig } from "./sample";
import type { SignatureConfig } from "./types";

const natural = { [PHOTO]: { width: 320, height: 320 }, [LOGO]: { width: 360, height: 150 } };
const check = (config: SignatureConfig, id: CheckId, more: Partial<Look> = {}) => {
  const found = examine({ config, natural, today: "2026-12-22", ...more }).find((one) => one.id === id);
  if (!found) throw new Error(id);
  return found;
};
const ids = (config: SignatureConfig, id: CheckId, more?: Partial<Look>) => check(config, id, more).findings.map((one) => one.id);
/** Every fix has to do what it says: the finding is gone afterwards. */
const fixes = (config: SignatureConfig, id: CheckId, finding: string, more?: Partial<Look>): SignatureConfig => {
  const fix = check(config, id, more).findings.find((one) => one.id === finding)?.fix;
  if (!fix) throw new Error(`no fix for ${finding}`);
  const next = fix.apply(config);
  expect(ids(next, id, more)).not.toContain(finding);
  return next;
};

it("has nothing to say about the example but that it is one", () => {
  const checks = examine({ config: sampleConfig(), natural, sample: SAMPLE_FIELDS, today: "2026-12-22" });
  expect(checks.map((one) => one.id)).toEqual(["details", "links", "pictures", "alt", "contrast", "size", "length"]);
  expect(findingsOf(checks).map((one) => [one.id, one.level])).toEqual([["sample", "note"], ["photo-example", "note"], ["logo-example", "note"]]);
  expect(surprises(findingsOf(checks))).toEqual([]);
  // The same lines of somebody with pictures of their own.
  const own = examine({ config: wren(), natural, today: "2026-12-22" });
  expect(findingsOf(own)).toEqual([]);
  expect(own[2].value).toBe("2, all load and are sharp");
});

describe("details", () => {
  it("warns of a stranger's number once somebody has begun", () => {
    const mine = { ...wren(), details: { ...wren().details, fullName: "Bo", email: "bo@crumb.example", jobTitle: "Baker" } };
    const finding = check(mine, "details", { sample: SAMPLE_FIELDS }).findings[0];
    expect(finding.level).toBe("warn");
    expect(finding.text).toContain("company, phone, website, address");
    const cleared = finding.fix?.apply(mine);
    expect(cleared?.details).toMatchObject({ fullName: "Bo", email: "bo@crumb.example", phone: "", website: "", photoUrl: PHOTO });
    expect(cleared?.disclaimer.text).toBe(mine.disclaimer.text);
  });
  it("asks for a name", () => expect(ids(writeField(wren(), "details.fullName", " "), "details")).toContain("name"));
});

it("says when icons from the public set do not load, and offers words", () => {
  const config = wren();
  config.style = { ...config.style, socialIconStyle: "brand", contactLabelStyle: "icon" };
  const icons = iconsIn(renderSignature(config));
  // Four ways to be reached and two networks.
  expect(icons).toHaveLength(6);
  expect(ids(config, "pictures")).toEqual([]);
  const missing = { natural: { ...natural, [icons[0]]: "missing" as const, [icons[1]]: "missing" as const } };
  expect(check(config, "pictures", missing).findings[0]).toMatchObject({ level: "warn", text: "2 icons could not be loaded from img.icons8.com." });
  expect(iconsIn(renderSignature(fixes(config, "pictures", "icons", missing)))).toEqual([]);
});

describe("links", () => {
  it("finds what leads nowhere or to somebody else", () => {
    const config = wren();
    config.details = { ...config.details, email: "wren@pigeon", website: "soon", phone: "ask me" };
    config.socials[0] = { network: "linkedin", url: "https://facebook.com/wren", enabled: true };
    config.socials[1] = { network: "x", url: "", enabled: true };
    config.cta = { ...config.cta, enabled: true, url: "nowhere" };
    config.meeting = { ...config.meeting, enabled: true, text: "" };
    config.whatsapp = { ...config.whatsapp, enabled: true, number: "07700 900123" };
    expect(ids(config, "links")).toEqual(["email", "website", "details.phone", "social-linkedin", "social-x", "cta-url", "meeting-text", "whatsapp"]);
    fixes(config, "links", "cta-url");
    fixes(config, "links", "social-x");
  });
  it("finds the pages of the example in the signature of somebody else", () => {
    const { details } = wren();
    const mine: SignatureConfig = { ...sampleConfig(), details: { ...details, fullName: "Bo", jobTitle: "Baker", company: "Crumb", email: "bo@crumb.example", phone: "+49 30 555", website: "crumb.example", address: "" } };
    const sample = { sample: SAMPLE_FIELDS };
    expect(check(mine, "details", sample).value).toBe("Yours");
    const found = check(mine, "links", sample);
    expect(found.findings).toMatchObject([{ id: "socials-example", level: "warn", text: "These networks lead to the pages of the example: LinkedIn, Instagram." }]);
    expect(surprises(found.findings)).toHaveLength(1);
    expect(renderSignature(fixes(mine, "links", "socials-example", sample))).not.toMatch(/linkedin|instagram/i);
    // A button that was only switched on leads there, too, until it has an address of its own.
    const button = { ...mine, cta: { ...mine.cta, enabled: true } };
    expect(ids(button, "links", sample)).toEqual(["socials-example", "cta-link-example"]);
    expect(ids(writeField(button, "cta.url", "crumb.example"), "links", sample)).toEqual(["socials-example"]);
    // Whoever only looks round is left alone, and so is somebody with pages of their own.
    expect(ids(sampleConfig(), "links", sample)).toEqual([]);
    expect(ids({ ...mine, socials: mine.socials.map((one) => (one.network === "linkedin" ? { ...one, url: "linkedin.com/in/bo" } : { ...one, enabled: false })) }, "links", sample)).toEqual([]);
  });
  it("knows the example in every language", () => {
    setDictionary("de", { "Head of Return Flights": "Leitung Rückflüge", "Book a return flight": "Rückflug buchen" });
    try {
      const shown = shownConfig(sampleConfig(), SAMPLE_FIELDS, "de");
      expect(shown.details.jobTitle).toBe("Leitung Rückflüge");
      expect(surprises(findingsOf(examine({ config: shown, natural, sample: SAMPLE_FIELDS, language: "de", today: "2026-12-22" })))).toEqual([]);
      expect(check(writeField(shown, "details.fullName", "Bo"), "details", { sample: SAMPLE_FIELDS }).findings[0].text).toContain("job title, company");
    } finally {
      setDictionary("en", {});
    }
  });
  it("turns http into https", () => {
    const next = fixes(writeField(wren(), "details.website", "http://pigeon.example"), "links", "http-details.website");
    expect(next.details.website).toBe("https://pigeon.example");
  });
});

describe("pictures", () => {
  it("says which ones are the example's once somebody has begun", () => {
    const { details } = sampleConfig();
    const mine = { ...sampleConfig(), details: { ...wren().details, fullName: "Bo", jobTitle: "Baker", email: "bo@crumb.example", photoUrl: details.photoUrl } };
    const found = findingsOf(examine({ config: mine, natural, sample: SAMPLE_FIELDS, today: "2026-12-22" }));
    expect(surprises(found).map((one) => one.id)).toEqual(["sample", "socials-example", "photo-example"]);
    expect(fixes(mine, "pictures", "photo-example", { sample: SAMPLE_FIELDS }).details.photoUrl).toBe("");
    expect(fixAll(found)).toEqual([]);
  });
  it("warns from the first line somebody has written, not before", () => {
    const seen = (config: SignatureConfig) => surprises(findingsOf(examine({ config, natural, sample: SAMPLE_FIELDS, today: "2026-12-22" }))).map((one) => one.text);
    expect(seen(sampleConfig())).toEqual([]);
    expect(seen(writeField(sampleConfig(), "details.fullName", "Bo"))[0]).toBe("Still from the example: job title, company, email, phone, website, address.");
  });
  it.each([
    ["data:image/png;base64,AAAA", "stop"],
    ["C:\\Users\\wren\\me.png", "stop"],
    ["http://a.example/me.png", "warn"],
    ["https://a.example/me.svg", "warn"],
    ["https://a.example/me.webp?v=2", "warn"],
    ["https://drive.google.com/file/d/1/view", "warn"],
  ])("judges the address %s", (url, level) => {
    const found = check(writeField(wren(), "details.photoUrl", url), "pictures");
    expect(found.level).toBe(level);
  });
  it("finds soft, squeezed, heavy and missing ones", () => {
    const config = wren();
    const with_ = (width: number, height: number) => ids(config, "pictures", { natural: { ...natural, [PHOTO]: { width, height } } });
    expect(with_(96, 96)).toEqual(["photo-soft"]);
    expect(with_(400, 300)).toEqual(["photo-shape"]);
    expect(with_(4000, 4000)).toEqual(["photo-heavy"]);
    expect(ids(config, "pictures", { natural: { ...natural, [PHOTO]: "missing" } })).toEqual(["photo-missing"]);
    const smaller = fixes(config, "pictures", "photo-soft", { natural: { ...natural, [PHOTO]: { width: 120, height: 120 } } });
    expect(smaller.style.photoSize).toBe(60);
  });
  it("says that a picture on this device stays here", () => {
    const config = { ...wren(), local: { photo: "data:image/png;base64,AAAA", logo: "", banner: "" } };
    expect(ids(config, "pictures")).toEqual([]);
    expect(ids(writeField(config, "details.photoUrl", ""), "pictures")).toEqual(["photo-local"]);
  });
  it("only looks at what the layout shows", () => expect(ids({ ...writeField(wren(), "details.photoUrl", "me.png"), templateId: "split" }, "pictures")).toEqual([]));
  it("knows when a banner is over", () => {
    const config = { ...wren(), banner: { ...wren().banner, enabled: true, until: "2026-12-21" } };
    expect(ids(config, "pictures")).toEqual(["banner-ended"]);
    expect(ids(config, "pictures", { today: "2026-12-21" })).toEqual([]);
    expect(ids(writeField(config, "banner.imageUrl", ""), "pictures")).toEqual(["banner-none"]);
  });
});

it("misses the words of a silent banner and writes them", () => {
  const config = { ...wren(), banner: { ...wren().banner, enabled: true, alt: "" } };
  expect(fixes(config, "alt", "banner-alt").banner.alt).toBe("Pigeon & Daughters");
});

describe("contrast", () => {
  it("measures as WCAG does", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
    expect(textOn("#FFE600")).toBe("#111827");
  });
  it("reads every ink on white and in the dark, in every layout", () => {
    for (const { value } of INKS) {
      for (const { id } of LAYOUTS) {
        const config = wren();
        const found = check({ ...config, templateId: id, cta: { ...config.cta, enabled: true }, style: { ...config.style, accentColor: value } }, "contrast");
        expect(`${value} ${id} ${found.findings.map((one) => one.text).join()}`).toBe(`${value} ${id} `);
      }
    }
  });
  it("repairs colours that are too pale, and stays close to them", () => {
    const pale = { ...wren(), style: { ...wren().style, accentColor: "#7FB2FF", mutedColor: "#B8C2CF" } };
    const next = fixes(fixes(pale, "contrast", "contrast-#7FB2FF"), "contrast", "contrast-#B8C2CF");
    expect(check(next, "contrast").level).toBe("good");
    expect(next.style.textColor).toBe(pale.style.textColor);
  });
  it("never calls a value just below the limit the limit", () => {
    // #777777 on white: a relative luminance of 0.18447, so 1.05 / 0.23447 = 4.478.
    const found = check(writeField({ ...wren(), style: { ...wren().style, mutedColor: "#777777" } }, "details.department", "Lofts"), "contrast");
    expect(found.findings[0].text).toBe("The quiet text colour is hard to read on white: 4.4 to 1, and 4.5 is the least.");
    expect(found.value).toBe("At least 4.4 to 1");
  });
  it("finds the nearest colour that passes", () => {
    expect(nearest("#1C55B0", () => true)).toBe("#1C55B0");
    expect(nearest("#1C55B0", () => false)).toBeNull();
  });
});

describe("in the dark", () => {
  const html = renderSignature({ ...wren(), templateId: "card", cta: { ...wren().cta, enabled: true } });
  it("turns paper dark and words light", () => {
    const [first] = pairsOf(darken(html, "partial"), "#1F1F1F");
    expect(contrast(first.colour, first.ground)).toBeGreaterThan(7);
  });
  it("leaves words and addresses alone", () => {
    const strange = renderSignature(writeField(wren(), "details.jobTitle", 'color:#123456; style="color:#123456"'));
    expect(darken(strange, "full")).toContain("color:#123456; style=&quot;color:#123456&quot;");
    expect(darken(html, "full").match(/https:[^"]+/g)).toEqual(html.match(/https:[^"]+/g));
  });
  it("keeps a coloured button in the one kind and turns it over in the other", () => {
    expect(darken(html, "partial")).toContain('bgcolor="#1C55B0"');
    expect(darken(html, "full")).not.toContain('bgcolor="#1C55B0"');
  });
});

describe("size and length", () => {
  const heavy = (): SignatureConfig => {
    const config = wren();
    return { ...config, socials: config.socials.map((one) => ({ ...one, url: "https://x.com/wren", enabled: true })), style: { ...config.style, socialIconStyle: "badge", contactLabelStyle: "icon" }, disclaimer: { ...config.disclaimer, enabled: true }, cta: { ...config.cta, enabled: true } };
  };
  it("stops at the limit of Gmail and finds the lightest way below it", () => {
    expect(renderSignature(heavy()).length).toBeGreaterThan(GMAIL_LIMIT);
    expect(check(heavy(), "size").level).toBe("stop");
    const next = fixes(heavy(), "size", "size");
    expect(renderSignature(next).length).toBeLessThan(GMAIL_LIMIT);
    expect(next.disclaimer.enabled).toBe(true);
  });
  it("writes a number in one way, that of the language", () => {
    const { length } = renderSignature(heavy());
    const [thousands, rest] = [Math.floor(length / 1000), String(length).slice(-3)];
    const said = () => {
      const { value, findings } = check(heavy(), "size");
      return [value, findings[0].text];
    };
    for (const one of said()) expect(one).toContain(`${thousands},${rest}`);
    setDictionary("de", {});
    try {
      for (const one of said()) expect(one).toContain(`${thousands}.${rest}`);
    } finally {
      setDictionary("en", {});
    }
  });
  it("counts the lines one sees, without the notice", () => {
    const config = wren();
    const lines = (more: Partial<SignatureConfig>) => check({ ...config, ...more }, "length").value;
    // Name, title, company, phone, email, website, address, networks.
    expect(lines({})).toBe("8 lines");
    expect(lines({ disclaimer: { enabled: true, text: "Private.\nPlease delete it." } })).toBe("8 lines");
    // On the right: phone, email, website, address, networks.
    expect(lines({ templateId: "split" })).toBe("5 lines");
    expect(lines({ templateId: "compact" })).toBe("3 lines");
    expect(lines({ style: { ...config.style, socialIconStyle: "badge", contactLabelStyle: "icon" } })).toBe("8 lines");
    expect(lines({ cta: { ...config.cta, enabled: true } })).toBe("9 lines");
  });
  it("names the trouble and not the lines", () => {
    expect(check(wren(), "length", { tooWide: 40 }).value).toBe("Too wide for phones");
    expect(check(writeField(wren(), "details.photoUrl", "me.png"), "pictures").value).toBe("1 will be missing");
  });
  it("says when a phone is too narrow", () => {
    expect(ids(wren(), "length", { tooWide: 40 })).toEqual(["wide"]);
    expect(ids(wren(), "length", { tooWide: 0 })).toEqual([]);
  });
});

it("fixes everything with a clear answer at once, but never throws the example away unasked", () => {
  const config = heavyHanded();
  const list = fixAll(findingsOf(examine({ config, natural, sample: SAMPLE_FIELDS, today: "2026-12-22" })));
  expect(list.map((one) => one.id)).not.toContain("sample");
  const next = list.reduce((now, one) => one.fix?.apply(now) ?? now, config);
  expect(next.style.accentColor).not.toBe("#FFD84D");
  expect(next.details.phone).toBe(config.details.phone);
});
function heavyHanded(): SignatureConfig {
  const config = wren();
  return { ...config, details: { ...config.details, fullName: "Bo" }, style: { ...config.style, accentColor: "#FFD84D" }, banner: { ...config.banner, enabled: true, alt: "" } };
}

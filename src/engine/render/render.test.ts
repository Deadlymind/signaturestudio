import { describe, expect, it } from "vitest";
import { inLanguage } from "../fields";
import { stylesOf, tokens } from "../html";
import { LAYOUTS } from "../looks";
import { blankConfig } from "../normal";
import { wren } from "../fixture";
import type { SignatureConfig } from "../types";
import { signatureLanguages } from "../words";
import { renderDocument, renderPlainText, renderSignature } from ".";

const nasty = `<img src=x onerror=alert(1)>"'&`;
const full = (): SignatureConfig => {
  const config = wren();
  return {
    ...config,
    details: { ...config.details, pronouns: "she/her", department: "Lofts", mobile: "+44 7700 900123" },
    whatsapp: { ...config.whatsapp, enabled: true, number: "+44 7700 900123" },
    cta: { ...config.cta, enabled: true },
    meeting: { ...config.meeting, enabled: true },
    banner: { ...config.banner, enabled: true },
    disclaimer: { ...config.disclaimer, enabled: true },
  };
};
/** Opening and closing tags must pair up, or a mail program repairs them its own way. */
const unbalanced = (html: string): string[] => {
  const open: string[] = [];
  const wrong: string[] = [];
  for (const token of tokens(html)) {
    if (token.kind === "open" && !token.closed) open.push(token.tag);
    if (token.kind === "close" && open.pop() !== token.tag) wrong.push(token.tag);
  }
  return [...wrong, ...open];
};

describe.each(LAYOUTS.map((layout) => layout.id))("layout %s", (layout) => {
  it("uses only what every mail program knows", () => {
    for (const style of ["brand", "accent", "mono", "badge", "text"] as const) {
      for (const label of ["icon", "letter", "word", "none"] as const) {
        for (const language of ["en", "ar"]) {
          const config = full();
          const html = renderSignature({ ...config, language, style: { ...config.style, socialIconStyle: style, contactLabelStyle: label } }, { layout });
          expect(unbalanced(html)).toEqual([]);
          expect(html).not.toMatch(/<(style|script|div|link|svg|form|!)/);
          expect(html).not.toMatch(/ class=| id=|data-|display:\s*(flex|grid)|float:|position:|url\(|undefined|NaN|\[object/);
          for (const token of tokens(html)) {
            if (token.kind !== "open") continue;
            if (token.tag === "table") expect(token.attrs).toMatchObject({ role: "presentation", cellpadding: "0", cellspacing: "0" });
            if (token.tag === "a") expect(token.attrs.href).toMatch(/^(https?:|mailto:|tel:)/);
            if (token.tag !== "img") continue;
            expect(token.attrs.src).toMatch(/^https:\/\//);
            expect(token.attrs.alt).toBeTruthy();
            expect(stylesOf(token.attrs).width).toBe(`${token.attrs.width}px`);
          }
        }
      }
    }
  });

  it("gives every cell with words its whole type, spaces between words included", () => {
    for (const contactLabelStyle of ["icon", "letter", "word", "none"] as const) {
      const config = full();
      const html = renderSignature({ ...config, style: { ...config.style, socialIconStyle: "text", contactLabelStyle } }, { layout });
      const cells: Record<string, string>[] = [];
      let words = 0;
      for (const token of tokens(html)) {
        if (token.kind === "open" && token.tag === "td") cells.push(stylesOf(token.attrs));
        if (token.kind === "close" && token.tag === "td") cells.pop();
        if (token.kind !== "text" || !/[^ \n]/.test(token.text)) continue;
        const type = cells[cells.length - 1];
        // A cell that is only a colour holds a space without a size.
        if (type?.["font-size"] === "0") continue;
        words += 1;
        expect(["font-family", "font-size", "line-height", "color"].filter((name) => !type?.[name]), token.text).toEqual([]);
      }
      expect(words).toBeGreaterThan(12);
    }
  });

  it("keeps names, links and pictures harmless", () => {
    const config = full();
    const evil: SignatureConfig = {
      ...config,
      details: { fullName: nasty, pronouns: nasty, jobTitle: nasty, department: nasty, company: nasty, email: `${nasty}@x.example`, phone: `+44 20 7946 0118${nasty}`, mobile: nasty, website: `https://x.example/${nasty}`, address: nasty, photoUrl: `https://x.example/${nasty}.png`, logoUrl: "javascript:alert(1)", logoLinkUrl: "javascript:alert(1)" },
      socials: config.socials.map((one) => ({ ...one, enabled: true, url: `https://x.example/${nasty}` })),
      whatsapp: { ...config.whatsapp, label: nasty, message: nasty },
      cta: { ...config.cta, text: nasty },
      banner: { ...config.banner, alt: nasty, linkUrl: "data:text/html,x" },
      disclaimer: { enabled: true, text: nasty },
    };
    const html = renderSignature(evil, { layout });
    expect(unbalanced(html)).toEqual([]);
    // Every tag is one of ours, and none of them listens to anything.
    for (const token of tokens(html)) {
      if (token.kind !== "open") continue;
      expect(["table", "tr", "td", "span", "a", "img", "br"]).toContain(token.tag);
      expect(Object.keys(token.attrs).filter((name) => name.startsWith("on"))).toEqual([]);
      expect(`${token.attrs.href ?? ""}${token.attrs.src ?? ""}`).not.toMatch(/javascript:|data:/);
    }
    const said = tokens(html).flatMap((token) => (token.kind === "text" ? [token.text] : [])).join("");
    expect(said).toContain(nasty);
  });

  it("stays below the limit of Gmail with everything of the example", () => {
    expect(renderSignature(wren(), { layout }).length).toBeLessThan(6000);
  });

  it("leaves nothing behind for empty fields", () => {
    expect(renderSignature({ ...blankConfig(), details: { ...blankConfig().details, fullName: "Wren" } }, { layout })).not.toMatch(/<(td|span)[^>]*><\/\1>/);
  });
});

it("never breaks a label or a phone number in the middle", () => {
  for (const contactLabelStyle of ["letter", "word"] as const) {
    const config = full();
    const html = renderSignature({ ...config, language: "de", style: { ...config.style, contactLabelStyle } });
    const styles = (words: string) => new RegExp(`<(?:span|a)[^>]*style="([^"]*)">${words}`).exec(html)?.[1];
    expect(styles("E-Mail")).toContain("white-space:nowrap");
    expect(styles("\\+44 20 7946 0118")).toContain("white-space:nowrap");
    // An address may be long, and has to give way on a phone.
    expect(styles("The Loft")).not.toContain("nowrap");
  }
});
it("prints no address that leads nowhere", () => {
  const config = wren();
  config.details.website = "not an address";
  for (const { id } of LAYOUTS) expect(renderSignature(config, { layout: id })).not.toContain("not an address");
});

it("chooses words on a colour that can be read", () => {
  const config = full();
  const on = (accentColor: string) => /bgcolor="#[0-9A-F]{6}" style="[^"]*"><a [^>]*?color:(#[0-9A-F]{6})/.exec(renderSignature({ ...config, style: { ...config.style, accentColor } }))?.[1];
  expect(on("#1C55B0")).toBe("#FFFFFF");
  expect(on("#CA8A04")).toBe("#111827");
  expect(on("#EA580C")).toBe("#111827");
});

it("ends a banner after its last day, not on it", () => {
  const config = { ...full(), banner: { ...full().banner, until: "2026-12-24" } };
  expect(renderSignature(config, { today: "2026-12-24" })).toContain("homing-season.png");
  expect(renderSignature(config, { today: "2026-12-25" })).not.toContain("homing-season.png");
  expect(renderPlainText(config, { today: "2026-12-25" })).not.toContain("Homing season");
});

describe("languages", () => {
  it("labels the signature in its own language, not in that of the app", () => {
    const config = wren();
    expect(renderSignature({ ...config, language: "de" }, { language: "fr" })).toContain(">Tel.:<");
    expect(renderSignature(config, { language: "fr" })).toContain(">Tél. :<");
    expect(renderPlainText({ ...config, language: "de" })).toContain("Telefon: +44 20 7946 0118");
  });

  it("turns the signature round for Arabic and Urdu", () => {
    const html = renderSignature({ ...wren(), language: "ar" });
    expect(html).toMatch(/^<table [^>]*lang="ar" dir="rtl" width="100%"/);
    expect(html).toContain("border-right:2px solid");
    expect(html).toContain('<span dir="ltr">+44 20 7946 0118</span>');
  });

  it("stands where its language begins, until somebody picks a side", () => {
    const side = (config: SignatureConfig, language: string) => {
      const cell = tokens(renderSignature(config, { language })).find((token) => token.kind === "open" && token.tag === "td");
      return cell?.kind === "open" ? (cell.attrs.align ?? "left") : "";
    };
    const free = wren();
    expect(["en", "de", "ar", "ur"].map((language) => side(free, language))).toEqual(["left", "left", "right", "right"]);
    // Nor does it matter in which language the app is: this is the Arabic version of an English signature.
    const both: SignatureConfig = { ...free, language: "en", variants: [{ language: "ar", texts: { "details.fullName": "ليلى منصور" } }] };
    expect([side(both, "ar"), side(inLanguage(both, "ar"), "en")]).toEqual(["left", "right"]);
    for (const alignment of ["left", "center", "right"] as const) expect(side({ ...free, style: { ...free.style, alignment } }, "ar")).toBe(alignment);
  });

  it.each(LAYOUTS.map(({ id }) => id))("puts every row of the layout %s on the far side, in both directions", (layout) => {
    const sides = (language: string, alignment: "left" | "right") => {
      const html = renderSignature({ ...full(), style: { ...full().style, alignment } }, { language, layout });
      return tokens(html).flatMap((token) => (token.kind === "open" && token.tag === "td" ? [token.attrs.align ?? "none"] : []));
    };
    const english = sides("en", "right");
    expect(english).toContain("right");
    const mirrored: Record<string, string> = { left: "right", right: "left" };
    expect(sides("ar", "left").map((side) => mirrored[side] ?? side)).toEqual(english);
  });

  it("has words for every language", () => {
    for (const language of signatureLanguages) expect(renderSignature({ ...wren(), language })).toContain(`lang="${language}"`);
  });

  it("takes over what a language says differently, and nothing else", () => {
    const config: SignatureConfig = { ...wren(), variants: [{ language: "fr", texts: { "details.jobTitle": "Cheffe des vols retour", "cta.text": " " } }] };
    const french = renderSignature(config, { language: "fr" });
    expect(french).toContain("Cheffe des vols retour");
    expect(french).toContain("Wren Halloway");
    expect(renderSignature(config, { language: "en" })).toContain("Head of Return Flights");
  });
});

describe("on the pages of the app", () => {
  it("marks fields and leads nowhere", () => {
    const html = renderSignature(full(), { screen: true });
    expect(html).not.toContain("<a ");
    for (const path of ["details.fullName", "details.jobTitle", "details.phone", "cta.text", "disclaimer.text"]) expect(html).toContain(`data-field="${path}"`);
    for (const part of ["photo", "logo", "banner", "divider", "button"]) expect(html).toContain(`data-part="${part}"`);
  });

  it("holds empty fields open only when asked", () => {
    const blank = blankConfig();
    expect(renderSignature(blank, { screen: true })).toBe("");
    const open = renderSignature(blank, { screen: true, keep: ["details.fullName", "details.phone"] });
    expect(open).toContain('data-field="details.fullName"');
    expect(open).toContain('data-field="details.phone"');
    expect(open).not.toContain('data-field="details.email"');
  });

  it("says the same as the copy", () => {
    const words = (html: string) => tokens(html).flatMap((token) => (token.kind === "text" ? [token.text] : [])).join("|").replace(/\s+/g, " ");
    for (const { id } of LAYOUTS) expect(words(renderSignature(full(), { layout: id, screen: true })).replace(/\|/g, "")).toBe(words(renderSignature(full(), { layout: id })).replace(/\|/g, ""));
  });
});

it("writes the signature in words", () => {
  expect(renderPlainText(full())).toBe(
    [
      "Wren Halloway (she/her)",
      "Head of Return Flights, Lofts",
      "Pigeon & Daughters",
      "Phone: +44 20 7946 0118",
      "Mobile: +44 7700 900123",
      "Email: wren@pigeon.example",
      "Web: pigeon.example",
      "WhatsApp: https://wa.me/447700900123?text=Hi!%20I%20found%20you%20through%20your%20email%20signature.",
      "Address: The Loft, 3 Roost Lane, Norwich",
      "LinkedIn: https://www.linkedin.com/in/wren-halloway",
      "Instagram: https://www.instagram.com/pigeon.and.daughters",
      "Book a return flight: https://pigeon.example/book",
      "Book a meeting: https://pigeon.example/meet",
      "Homing season: every letter finds its way back: https://pigeon.example/homing-season",
      "",
      wren().disclaimer.text,
    ].join("\n"),
  );
});

it("puts a title into the page without opening a tag", () => {
  expect(renderDocument("<table></table>", { title: "</title><script>" })).toContain("<title>&lt;/title&gt;&lt;script&gt;</title>");
});

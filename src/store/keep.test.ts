import { describe, expect, it } from "vitest";
import { examine, findingsOf, fixAll, surprises } from "@/engine/checks";
import { renderSignature } from "@/engine/render";
import { SAMPLE_FIELDS, stillSample } from "@/engine/sample";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { CLASSIC, classicSaved, classicWork, isFresh, joined, KEYS, newWork, normalizeWork, putBack, readProgram, readSettings, type Saved, savedOf, settingsFile, textOfSaved, written } from "./keep";

/** Word for word what the classic design writes into localStorage for somebody who has changed the example. */
const old = {
  version: 1,
  templateId: "executive",
  details: {
    fullName: "Tilda O'Brien",
    pronouns: "she/her",
    jobTitle: "Senior Kettle Whisperer",
    department: "Hot Drinks",
    company: "Copper & Steam",
    email: "tilda@coppersteam.example",
    phone: "+44 113 496 0101",
    mobile: "",
    website: "https://coppersteam.example",
    address: "500 Market Street, San Francisco, CA",
    photoUrl: "https://coppersteam.example/tilda.jpg",
    logoUrl: "https://coppersteam.example/logo.png",
    logoLinkUrl: "",
  },
  socials: [
    { network: "github", url: "https://github.com/tilda-example", enabled: true },
    { network: "linkedin", url: "https://www.linkedin.com/in/tilda-example", enabled: true },
    { network: "x", url: "https://x.com/averymorgan", enabled: false },
  ],
  whatsapp: { enabled: true, number: "+44 7700 900456", message: "Hi! I found you through your email signature.", label: "Chat on WhatsApp" },
  cta: { enabled: true, text: "Visit our website", url: "https://coppersteam.example", variant: "outline", radius: 6 },
  meeting: { enabled: false, text: "Book a meeting", url: "https://cal.com/" },
  banner: { enabled: true, imageUrl: "https://signaturestudio.deadlymind.com/locales/banner-en.png", linkUrl: "https://coppersteam.example/spring", alt: "Spring launch — save 20%", width: 480 },
  disclaimer: { enabled: false, text: "This email and any attachments are confidential." },
  style: { accentColor: "#0f766e", textColor: "#1F2937", mutedColor: "#6B7280", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 13, nameSize: 18, photoSize: 88, photoShape: "rounded", logoWidth: 120, alignment: "left", spacing: 10, socialIconStyle: "badge", socialIconSize: 20, contactLabelStyle: "icon" },
};
/** The example as the classic design stores it before anybody has touched it. */
const oldExample = {
  ...old,
  templateId: "classic",
  details: { fullName: "Avery Morgan", pronouns: "", jobTitle: "Head of Partnerships", department: "", company: "Northwind Studio", email: "avery@northwind.studio", phone: "+1 (555) 014-2290", mobile: "", website: "https://northwind.studio", address: "500 Market Street, San Francisco, CA", photoUrl: "https://randomuser.me/api/portraits/women/44.jpg", logoUrl: "https://placehold.co/360x100/0F172A/FFFFFF/png?text=NORTHWIND&font=montserrat", logoLinkUrl: "" },
  socials: ["linkedin", "x", "facebook", "instagram", "youtube", "github", "tiktok", "behance", "dribbble", "pinterest", "medium", "telegram", "threads", "discord"].map((network) => ({
    network,
    url: { linkedin: "https://www.linkedin.com/in/avery-morgan", x: "https://x.com/averymorgan", instagram: "https://www.instagram.com/northwind.studio" }[network] ?? "",
    enabled: ["linkedin", "x", "instagram"].includes(network),
  })),
  whatsapp: { enabled: false, number: "", message: "Hi! I found you through your email signature.", label: "Chat on WhatsApp" },
  cta: { enabled: true, text: "Visit our website", url: "https://northwind.studio", variant: "filled", radius: 6 },
  banner: { enabled: false, imageUrl: "https://signaturestudio.deadlymind.com/locales/banner-en.png", linkUrl: "https://northwind.studio", alt: "Spring launch — save 20%", width: 480 },
  disclaimer: { enabled: false, text: "This email and any attachments are confidential and intended solely for the addressee. If you have received this email in error, please notify the sender and delete it. Any unauthorised use, disclosure or copying is prohibited." },
  style: { ...old.style, accentColor: "#2563EB", fontFamily: "Arial, Helvetica, sans-serif", photoShape: "circle", socialIconStyle: "brand" },
};
const oldFields = ["details.fullName", "details.jobTitle", "details.company", "details.address", "whatsapp.message", "whatsapp.label", "cta.text", "meeting.text", "banner.alt", "banner.imageUrl", "disclaimer.text", "style.alignment"];

/** localStorage, filled. */
const place = (entries: Record<string, unknown>) => {
  const map = new Map(Object.entries(entries).map(([key, value]) => [key, typeof value === "string" ? value : JSON.stringify(value)]));
  return { getItem: (key: string) => map.get(key) ?? null };
};

describe("the signature that is open in the classic design", () => {
  it("opens with everything in it", () => {
    const work = classicWork(place({ [CLASSIC.current]: { config: old, activeId: "abc" }, [CLASSIC.sample]: ["details.address", "cta.text", "banner.alt", "banner.imageUrl"] }));
    expect(work?.activeId).toBe("abc");
    const { style, socials, banner, ...rest } = old;
    expect(work?.config).toMatchObject({ ...rest, style: { ...style, accentColor: "#0F766E" }, banner: { ...banner, until: "" }, language: "", variants: [] });
    expect(work?.config.socials.slice(0, 3)).toEqual(socials);
    expect(work?.config.socials).toHaveLength(14);
    // What nobody had changed yet is still known to be the example's.
    expect(work && stillSample(work.config, work.sample)).toEqual(["details.address", "cta.text", "meeting.url", "banner.alt", "banner.imageUrl"]);
  });

  it("stays on the side where it stood, also in Arabic", () => {
    const side = (alignment: string, noted: unknown) => classicWork(place({ [CLASSIC.current]: { config: { ...old, style: { ...old.style, alignment } }, activeId: null }, [CLASSIC.sample]: noted }))?.config.style.alignment;
    // As long as nobody has picked a side, the classic design notes it and follows the language.
    expect(side("left", ["cta.text", "style.alignment"])).toBe("");
    expect([side("left", []), side("left", null), side("center", []), side("right", [])]).toEqual(["left", "left", "center", "right"]);
  });

  it("does not take the example's photo, logo, website and button for somebody's own", () => {
    // Three lines typed over in the classic design. It only notes words, and nothing at all for a signature with a name.
    const begun = { ...oldExample, details: { ...oldExample.details, fullName: "Tilda O'Brien", email: "tilda@coppersteam.example", phone: "+44 113 496 0101" } };
    const words = oldFields.filter((path) => path !== "details.fullName");
    const open = classicWork(place({ [CLASSIC.current]: { config: begun, activeId: null }, [CLASSIC.sample]: words }));
    const [saved] = classicSaved(place({ [CLASSIC.saved]: [{ id: "a", name: "Work", updatedAt: "2025-11-03T09:41:00.000Z", config: begun }] }));
    const said = (one: { config: SignatureConfig; sample: FieldPath[] } | null) => (one ? surprises(findingsOf(examine({ config: one.config, sample: one.sample, language: "en", today: "2026-12-23" }))) : []);
    const strange = ["These networks lead to the pages of the example: LinkedIn, X (Twitter), Instagram.", "Button: it still leads to the example.", "Still from the example: Photo.", "Still from the example: Logo."];
    expect(said(open).map((one) => one.text)).toEqual(["Still from the example: job title, company, website, address.", ...strange]);
    // Anybody may be called Avery Morgan or work at 500 Market Street, but not at northwind.studio.
    expect(said(saved).map((one) => one.text)).toEqual(["Still from the example: website.", ...strange]);
    // It is offered to take them out, one by one, and never done without asking.
    expect(fixAll(said(saved))).toEqual([]);
    const clean = said(saved).reduce((config, one) => (one.fix ? one.fix.apply(config) : config), saved.config);
    for (const left of ["randomuser.me", "placehold.co", "northwind.studio"]) expect(renderSignature(saved.config)).toContain(left);
    expect(renderSignature(clean)).not.toMatch(/randomuser|placehold|northwind|avery/);
    expect(renderSignature(clean)).toContain("tilda@coppersteam.example");
    expect(said({ ...saved, config: clean })).toEqual([]);
  });

  it("looks the way it did: same layout, same words, same links", () => {
    const work = classicWork(place({ [CLASSIC.current]: { config: old, activeId: null } }));
    const html = work ? renderSignature(work.config) : "";
    for (const piece of ["Tilda O&#39;Brien", "Copper &amp; Steam", "mailto:tilda@coppersteam.example", "tel:+441134960101", "https://github.com/tilda-example", "https://wa.me/447700900456", "Georgia, 'Times New Roman', serif", "#0F766E", 'src="https://coppersteam.example/logo.png"']) expect(html).toContain(piece);
    // The banner of the example is on this app's server, and no letter loads anything from there.
    expect(html).not.toContain("banner-en.png");
  });

  it("gives way to the new example when it was only the old one", () => {
    expect(classicWork(place({ [CLASSIC.current]: { config: oldExample, activeId: null }, [CLASSIC.sample]: oldFields }))).toBeNull();
    expect(classicWork(place({ [CLASSIC.current]: { config: oldExample, activeId: null } }))).toBeNull();
    // Saved under a name, it is somebody's.
    expect(classicWork(place({ [CLASSIC.current]: { config: oldExample, activeId: "abc" } }))).not.toBeNull();
    // With another colour, somebody has begun.
    expect(classicWork(place({ [CLASSIC.current]: { config: { ...oldExample, style: { ...oldExample.style, accentColor: "#DB2777" } }, activeId: null } }))?.config.style.accentColor).toBe("#DB2777");
  });

  it("survives nonsense", () => {
    for (const bad of ["", "{", "null", "[]", '{"config":3}', '"x"']) expect(classicWork(place({ [CLASSIC.current]: bad }))).toBeNull();
    const work = classicWork(place({ [CLASSIC.current]: { config: { details: { fullName: 7, email: "a@b.example" }, style: { fontSize: 900, accentColor: "red;}" }, templateId: "none" }, activeId: 5 }, [CLASSIC.sample]: "x" }));
    expect(work).toMatchObject({ activeId: null, sample: [], config: { templateId: "classic", details: { fullName: "", email: "a@b.example" }, style: { fontSize: 18, accentColor: "#1C55B0" } } });
  });

  it("is the same text for the same work, whatever the order of its fields", () => {
    const turned = Object.fromEntries(Object.entries(old).reverse());
    const text = (config: object) => JSON.stringify(classicWork(place({ [CLASSIC.current]: { config, activeId: "abc" } })));
    expect(text(turned)).toBe(text(old));
    expect(text({ ...old, details: { ...old.details, mobile: "1" } })).not.toBe(text(old));
  });
});

describe("the list of saved signatures", () => {
  const entry = { id: "a", name: "Work", updatedAt: "2025-11-03T09:41:00.000Z", config: old };

  it("is read as the classic design wrote it", () => {
    const [work, blank] = classicSaved(place({ [CLASSIC.saved]: [entry, { ...entry, id: "b", name: "  " }] }));
    expect(work).toMatchObject({ id: "a", name: "Work", updatedAt: entry.updatedAt, sample: ["meeting.url", "banner.imageUrl"], config: { templateId: "executive", details: old.details } });
    expect(blank.name).toBe("");
  });
  it("leaves out what is broken and keeps the rest", () => {
    expect(savedOf(JSON.stringify([null, 3, { name: "x" }, entry, entry])).map((one) => one.id)).toEqual(["restored-2", "a", "restored-4"]);
    for (const bad of [null, "", "{", "{}"]) expect(savedOf(bad)).toEqual([]);
  });
  it("puts a deleted entry back where it was", () => {
    const list = savedOf(JSON.stringify(["a", "b", "c"].map((id) => ({ ...entry, id }))));
    const without = list.filter((one) => one.id !== "b");
    expect(putBack(without, list[1], 1).map((one) => one.id)).toEqual(["a", "b", "c"]);
    expect(putBack(list, list[1], 1)).toHaveLength(3);
  });
});

describe("what is news in the classic design", () => {
  const one = (id: string, name: string, fullName = name): Saved => savedOf(JSON.stringify([{ id, name, updatedAt: "2025-11-03T09:41:00.000Z", config: { details: { fullName } } }]))[0];
  const never = () => false;
  const newId = () => "new";
  const names = (list: readonly Saved[]) => list.map(({ id, name }) => `${id} ${name}`);

  it("comes in at the top, in its order", () => {
    expect(names(joined([one("x", "Mine")], [one("a", "Work"), one("b", "Home")], never, newId))).toEqual(["a Work", "b Home", "x Mine"]);
  });
  it("takes the place of the version from before", () => {
    const list = joined([one("x", "Mine"), one("a", "Work")], [one("a", "Work", "Bo")], never, newId);
    expect(names(list)).toEqual(["x Mine", "a Work"]);
    expect(list[1].config.details.fullName).toBe("Bo");
  });
  it("never takes the place of something that was changed here", () => {
    const mine = one("a", "Work", "Changed here");
    const list = joined([mine], [one("a", "Work", "Changed there")], (entry) => entry === mine, newId);
    expect(list.map(({ id, config }) => [id, config.details.fullName])).toEqual([["new", "Changed there"], ["a", "Changed here"]]);
  });
  it("brings nothing in twice", () => {
    const mine = one("a", "Work", "Bo");
    expect(joined([mine], [one("a", "Work", "Bo")], () => true, newId)).toEqual([mine]);
    expect(joined([one("other", "Work", "Bo")], [one("a", "Work", "Bo")], never, newId)).toHaveLength(1);
  });
  it("is no news when only the day of saving is another one", () => {
    const entry = one("a", "Work");
    expect(textOfSaved({ ...entry, updatedAt: "2026-01-01T00:00:00.000Z" })).toBe(textOfSaved(entry));
    expect(textOfSaved({ ...entry, name: "Home" })).not.toBe(textOfSaved(entry));
  });
});

describe("settings files", () => {
  it("opens the files of the classic design", () => {
    const file = { app: "SignatureStudio", version: 1, exportedAt: "2025-11-03T09:41:00.000Z", name: "Tilda at work", config: old };
    expect(readSettings(`\uFEFF${JSON.stringify(file)}`)).toMatchObject({ name: "Tilda at work", config: { details: old.details, templateId: "executive" } });
    expect(readSettings(JSON.stringify(old))).toMatchObject({ name: "Tilda O'Brien", config: { details: old.details } });
  });
  it("writes files that come back whole", () => {
    const { config } = newWork();
    expect(readSettings(JSON.stringify(settingsFile(config, "Wren", new Date(0))))).toEqual({ name: "Wren", config });
  });
  it("never fills gaps with the example", () => {
    const read = readSettings(JSON.stringify({ details: { fullName: "Bo" } }));
    expect(read).toMatchObject({ config: { details: { fullName: "Bo", email: "", phone: "" } } });
  });
  it("says what is wrong", () => {
    expect(readSettings("hello")).toBe("json");
    expect(readSettings("[1]")).toBe("none");
    expect(readSettings('{"a":1}')).toBe("other");
  });
});

it("knows when a person has begun", () => {
  const work = newWork();
  expect(isFresh(work)).toBe(true);
  expect(isFresh(normalizeWork(JSON.parse(JSON.stringify(work))))).toBe(true);
  const mine = written(work, { ...work.config, details: { ...work.config.details, fullName: "Bo" } }, "details.fullName");
  expect(isFresh(mine)).toBe(false);
  expect(mine.sample).toEqual(SAMPLE_FIELDS.filter((path) => path !== "details.fullName"));
  expect(isFresh({ ...work, activeId: "a" })).toBe(false);
});

it("remembers a mail program, or takes the first", () => {
  expect(readProgram(place({ [KEYS.program]: "thunderbird" }))).toBe("thunderbird");
  expect(readProgram(place({ [KEYS.program]: "pine" }))).toBe("gmail");
});

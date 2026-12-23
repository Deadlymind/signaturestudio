import { describe, expect, it } from "vitest";
import { withoutPictures } from "./blocked";
import { LOGO, wren } from "./fixture";
import { decode, tokens } from "./html";
import { LAYOUTS } from "./looks";
import { blankConfig } from "./normal";
import { htmlFile, letterFile, outlookFolder } from "./out";
import { renderPlainText, renderSignature } from "./render";
import { formerSample, sampleConfig } from "./sample";
import type { SignatureConfig } from "./types";

const dot = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const own = (): SignatureConfig => {
  const sample = wren();
  return { ...sample, details: { ...sample.details, photoUrl: "" }, local: { ...sample.local, photo: `data:image/png;base64,${dot}`, banner: `data:image/png;base64,${dot}` } };
};
/** The parts of a letter, unpacked. */
const parts = (letter: string) => letter.split(/\r\n--=_signature_\w+(?:--)?\r\n/).map((part) => part.split("\r\n\r\n")).map(([head, body = ""]) => ({ head, body: body.replace(/\s/g, "") }));
const text = (base64: string) => new TextDecoder().decode(Uint8Array.from(atob(base64), (one) => one.charCodeAt(0)));

describe("a letter to oneself", () => {
  const letter = letterFile(own(), "en", { subject: "How it looks", text: "Tom & Wren <test>", date: new Date(Date.UTC(2026, 4, 31, 9, 41)) });
  it("is open for sending and goes to the person's own address", () => {
    expect(letter).toMatch(/^X-Unsent: 1\r\nTo: wren@pigeon\.example\r\nSubject: How it looks\r\n/);
  });
  it("carries the picture that is only on this device, and only that one", () => {
    const pictures = parts(letter).filter((part) => part.head.includes("image/png"));
    expect(pictures).toHaveLength(1);
    expect(pictures[0].head).toContain("Content-ID: <photo@signature>");
    expect(pictures[0].body).toBe(dot);
    const html = text(parts(letter).find((part) => part.head.includes("text/html"))?.body ?? "");
    expect(html).toContain('src="cid:photo@signature"');
    expect(html).toContain("Tom &amp; Wren &lt;test&gt;");
    expect(html).toContain(LOGO);
  });
  it("has the same in plain words", () => {
    expect(text(parts(letter).find((part) => part.head.includes("text/plain"))?.body ?? "")).toMatch(/^Tom & Wren <test>\n\nWren Halloway\n/);
  });
});

describe("files for the folder of classic Outlook", () => {
  it("find their picture beside them, whatever the name", () => {
    const files = outlookFolder(own(), "en", "Wren & Töchter #1");
    expect(files.map((file) => file.name)).toEqual(["Wren & Töchter #1.htm", "Wren & Töchter #1.txt", "Wren & Töchter #1_files/photo.png"]);
    const address = decode(/<img src="([^"]*photo[^"]*)"/.exec(String(files[0].data))?.[1] ?? "");
    // As a browser or Word would look for it, from the place of the page.
    expect(decodeURIComponent(new URL(address, "file:///C:/Signatures/x.htm").pathname)).toBe("/C:/Signatures/Wren & Töchter #1_files/photo.png");
    expect(new URL(address, "file:///C:/Signatures/x.htm").hash).toBe("");
  });
});

describe("a page with the signature", () => {
  it("leaves out what nobody else could see", () => {
    const html = htmlFile(own(), "de", "<Wren>");
    expect(html).toContain("<title>&lt;Wren&gt;</title>");
    expect(html).toContain('<html lang="de" dir="ltr">');
    expect(html).not.toContain("data:");
  });
});

describe("with pictures held back", () => {
  it("shows the words in a frame of the same size", () => {
    const html = withoutPictures(renderSignature(wren()));
    expect(html).not.toContain("<img");
    expect(html).toMatch(/width:96px;height:96px;[^"]*">Wren Halloway<\/span>/);
    expect(html).toMatch(/width:96px;min-height:34px;[^"]*">Pigeon &amp; Daughters<\/span>/);
  });
  it("cannot be broken by the words", () => {
    const blank = blankConfig();
    const html = withoutPictures(renderSignature({ ...blank, details: { ...blank.details, fullName: '"><b>Al', photoUrl: "https://a.example/b.png" } }));
    expect(html).not.toContain("<b>");
    expect(html).toContain("&quot;&gt;&lt;b&gt;Al</span>");
  });
});

describe("nothing in a letter is loaded from this app", () => {
  const banner = (config: SignatureConfig): SignatureConfig => ({ ...config, banner: { ...config.banner, enabled: true } });
  it.each([
    ["the example", banner(sampleConfig())],
    ["the example of the classic design", banner(formerSample())],
  ])("%s", (_name, config) => {
    const date = new Date(0);
    const all = [
      ...LAYOUTS.flatMap(({ id }) => (["brand", "accent", "mono", "badge", "text"] as const).map((socialIconStyle) => renderSignature({ ...config, templateId: id, style: { ...config.style, socialIconStyle, contactLabelStyle: "icon" } }))),
      renderPlainText(config),
      htmlFile(config, "en", "Wren"),
      letterFile(config, "en", { subject: "Test", text: "Test", date }),
      ...parts(letterFile(config, "en", { subject: "Test", text: "Test", date })).slice(1).map((part) => text(part.body || "")),
      ...outlookFolder(config, "en", "Wren").map((one) => (typeof one.data === "string" ? one.data : new TextDecoder("utf-16le").decode(one.data))),
    ];
    for (const one of all) expect(one).not.toMatch(/deadlymind|signaturestudio/i);
    // What is left to load: the person's own pictures and the small ones of Icons8.
    const hosts = new Set(all.flatMap((one) => tokens(one)).flatMap((token) => (token.kind === "open" && token.tag === "img" ? [new URL(token.attrs.src).hostname] : [])));
    expect([...hosts].filter((host) => !["randomuser.me", "placehold.co"].includes(host))).toEqual(["img.icons8.com"]);
  });
});

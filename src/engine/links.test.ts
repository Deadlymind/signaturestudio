import { describe, expect, it } from "vitest";
import { displayUrl, esc, HOME, hostOf, isEmail, isOurs, mailHref, safeImage, safeLink, telHref, whatsappHref } from "./links";
import { fitsNetwork, networkOf, socialHref } from "./networks";

describe("safeLink", () => {
  it.each([
    ["https://pigeon.example", "https://pigeon.example"],
    ["  pigeon.example/loft?a=1&b=2 ", "https://pigeon.example/loft?a=1&b=2"],
    ["www.pigeon.example", "https://www.pigeon.example"],
    ["//cdn.pigeon.example/a.png", "https://cdn.pigeon.example/a.png"],
    ["HTTP://pigeon.example", "HTTP://pigeon.example"],
    ["https:/pigeon.example", "https://pigeon.example"],
    ["pigeon.example:8080/loft", "https://pigeon.example:8080/loft"],
    ["https://pigeon.example/a b", "https://pigeon.example/a%20b"],
    ["https://pigeon.example/a%20b", "https://pigeon.example/a%20b"],
    ["mailto:wren@pigeon.example", "mailto:wren@pigeon.example"],
    ["tel:+442079460118", "tel:+442079460118"],
    ["https://bücher.example/größe", "https://xn--bcher-kva.example/gr%C3%B6%C3%9Fe"],
  ])("keeps %s", (raw, href) => expect(safeLink(raw)).toBe(href));

  it.each(["", " ", "javascript:alert(1)", "JaVaScRiPt:alert(1)", "javascript:1/alert(1)", "data:text/html,x", "file:///c:/x", "vbscript:x", "https://", "https:", "mailto:", "company", "just words", "https://company", "a b.c d", "/loft"])("drops %s", (raw) => expect(safeLink(raw)).toBe(""));

  it("never lets a quote or a bracket through", () => {
    for (const raw of [`https://a.example/"onmouseover="x`, "https://a.example/<b>", "a.example/'x'"]) expect(safeLink(raw)).not.toMatch(/["'<>]/);
  });
});

it("takes only public pictures", () => {
  expect(safeImage("https://a.example/me.png")).toBe("https://a.example/me.png");
  expect(safeImage("https://a.example/my photo.png")).toBe("https://a.example/my%20photo.png");
  for (const raw of ["data:image/png;base64,AAAA", "C:\\me.png", "/me.png", "me.png", "file:///me.png", "a.example/me.png"]) expect(safeImage(raw)).toBe("");
});

it("never lets a letter load anything from this app", () => {
  for (const ours of [`${HOME}/sample/wren.png`, ` ${HOME}`, "http://SignatureStudio.deadlymind.com/locales/banner-en.png", "//signaturestudio.deadlymind.com:443/a.png"]) {
    expect(isOurs(ours)).toBe(true);
    expect(safeImage(ours)).toBe("");
  }
  for (const other of ["https://deadlymind.com/a.png", "https://signaturestudio.deadlymind.com.example/a.png", "https://a.example/?from=signaturestudio.deadlymind.com"]) expect(safeImage(other)).toBe(other);
});

describe("telHref", () => {
  // Worked out by hand: country code, no "(0)", no "00", then the digits as they stand.
  it.each([
    ["+49 (0)30 123456", "tel:+4930123456"],
    ["+49(0)30/123456", "tel:+4930123456"],
    ["+49 ( 0 ) 30 12 34 56", "tel:+4930123456"],
    ["+49-(0)30-123456", "tel:+4930123456"],
    ["0049 (0)30 123456", "tel:+4930123456"],
    ["(+49) (0)30 123456", "tel:+4930123456"],
    ["(+49) 30 123456", "tel:+4930123456"],
    ["00 41 44 668 18 00", "tel:+41446681800"],
    ["030 / 123 456-78", "tel:03012345678"],
    ["+39 06 1234 5678", "tel:+390612345678"],
    ["1-800-PIGEONS", "tel:18007443667"],
    ["020 7946 0118 HOME", "tel:02079460118"],
    ["+44 20 7946 0118", "tel:+442079460118"],
    ["+44 (0)20 7946 0118", "tel:+442079460118"],
    ["(020) 7946-0118", "tel:02079460118"],
    ["020 7946 0118 ext. 12", "tel:02079460118;ext=12"],
    ["020 7946 0118 x12", "tel:02079460118;ext=12"],
    ["Fax 020 7946 0958", "tel:02079460958"],
    ["+44 20 7946 0118 / +44 20 7946 0119", "tel:+442079460118"],
    ["020 7946 0118 or 020 7946 0119", "tel:02079460118"],
    ["ask at the desk", ""],
    ["+", ""],
  ])("%s", (raw, href) => expect(telHref(raw)).toBe(href));
});

it("writes mail and chat addresses that hold", () => {
  expect(mailHref(" wren@pigeon.example ")).toBe("mailto:wren@pigeon.example");
  expect(mailHref("wren+post@pigeon.example")).toBe("mailto:wren+post@pigeon.example");
  expect(mailHref("a?cc=b@c.example&x#y@pigeon.example")).toBe("mailto:a%3Fcc%3Db@c.example%26x%23y@pigeon.example");
  expect(mailHref('a"b\'c@pigeon.example')).toBe("mailto:ab%27c@pigeon.example");
  expect(whatsappHref("+44 (0)7700 900123", "Hi & it's me")).toBe("https://wa.me/447700900123?text=Hi%20%26%20it%27s%20me");
  expect(whatsappHref("0044 7700 900123", "")).toBe("https://wa.me/447700900123");
  expect(whatsappHref("none", "Hi")).toBe("");
});

it("knows a complete email address", () => {
  for (const good of ["a@b.example", "first.last+tag@sub.example.co"]) expect(isEmail(good)).toBe(true);
  for (const bad of ["a@b", "a.example", "a@b.", "a b@c.example", "a@b.example, c@d.example", "@b.example"]) expect(isEmail(bad)).toBe(false);
});

it("shows addresses the way people say them", () => {
  expect(displayUrl("https://www.pigeon.example/")).toBe("pigeon.example");
  expect(displayUrl("http://pigeon.example/loft/")).toBe("pigeon.example/loft");
  expect(hostOf("https://www.pigeon.example/loft")).toBe("pigeon.example");
  expect(hostOf("nowhere")).toBe("");
});

describe("networks", () => {
  it.each([
    ["linkedin", "wren-halloway", "https://www.linkedin.com/in/wren-halloway"],
    ["linkedin", "https://linkedin.com/in/wren", "https://linkedin.com/in/wren"],
    ["linkedin", "linkedin.com/in/wren", "https://linkedin.com/in/wren"],
    ["x", "@wren", "https://x.com/wren"],
    ["instagram", "wren.halloway", "https://www.instagram.com/wren.halloway"],
    ["medium", "blog.pigeon.example", "https://blog.pigeon.example"],
    ["tiktok", "@wren", "https://www.tiktok.com/@wren"],
    ["x", "javascript:alert(1)", ""],
    ["x", "", ""],
  ] as const)("%s: %s", (network, raw, href) => expect(socialHref(network, raw)).toBe(href));

  it("tells whose address it is", () => {
    expect(fitsNetwork("linkedin", "https://uk.linkedin.com/in/wren")).toBe(true);
    expect(fitsNetwork("linkedin", "https://www.facebook.com/wren")).toBe(false);
    expect(fitsNetwork("x", "https://netflix.com/wren")).toBe(false);
    expect(fitsNetwork("pinterest", "https://www.pinterest.de/wren")).toBe(true);
    expect(networkOf("https://youtu.be/abc")).toBe("youtube");
    expect(networkOf("https://pigeon.example")).toBeUndefined();
  });
});

it("escapes everything that could end a text or an attribute", () => {
  expect(esc(`<b title="x">Tom & Jerry's</b>`)).toBe("&lt;b title=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/b&gt;");
});

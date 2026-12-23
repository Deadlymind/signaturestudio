import { describe, expect, it } from "vitest";
import { LAYOUTS } from "./looks";
import { blankConfig } from "./normal";
import { type Reading, readCard, readSignature, realAddress, takeOver } from "./read";
import { renderPlainText, renderSignature } from "./render";
import { wren } from "./fixture";
import type { FieldPath, SignatureConfig } from "./types";

const full = (): SignatureConfig => {
  const config = wren();
  return {
    ...config,
    details: { ...config.details, pronouns: "she/her", department: "Lofts", mobile: "+44 7700 900123" },
    whatsapp: { enabled: true, number: "+44 7700 900123", message: "Hi & hello", label: "Chat on WhatsApp" },
    cta: { ...config.cta, enabled: true },
    meeting: { enabled: true, text: "Book a meeting", url: "https://cal.com/wren-example" },
    banner: { ...config.banner, enabled: true },
    disclaimer: { ...config.disclaimer, enabled: true },
  };
};
const at = (reading: Reading, path: FieldPath | "") => reading.pieces.filter((one) => one.path === path).map((one) => one.text);

describe.each(LAYOUTS.map((layout) => layout.id))("a signature of this app in the layout %s", (templateId) => {
  it("comes back as it went out", () => {
    for (const contactLabelStyle of ["icon", "letter", "word", "none"] as const) {
      for (const socialIconStyle of ["text", "brand", "badge"] as const) {
        for (const language of ["en", "de", "fr", "ar", "ja"]) {
          const config = { ...full(), templateId, language, style: { ...full().style, contactLabelStyle, socialIconStyle } };
          const reading = readSignature(renderSignature(config));
          const back = takeOver(blankConfig(), reading.pieces, reading.socials, reading.style);
          const { fullName, company, email, phone, mobile, website, address } = config.details;
          expect(back.details).toMatchObject({ fullName, company, email, phone, mobile, website, address });
          expect(back.details.jobTitle).toContain("Head of Return Flights");
          expect(back.whatsapp).toMatchObject({ enabled: true, number: "+447700900123", message: "Hi & hello" });
          expect(back.cta).toMatchObject({ enabled: true, text: config.cta.text, url: config.cta.url });
          expect(back.meeting.url).toBe(config.meeting.url);
          expect(back.banner).toMatchObject({ enabled: true, imageUrl: config.banner.imageUrl, alt: config.banner.alt, linkUrl: config.banner.linkUrl });
          expect(back.disclaimer.text).toBe(config.disclaimer.text);
          expect(back.socials.filter((one) => one.enabled).map((one) => one.network)).toEqual(["linkedin", "instagram"]);
          expect(back.style.accentColor).toBe(config.style.accentColor);
          expect(back.style.fontFamily).toBe(config.style.fontFamily);
        }
      }
    }
  });
});

// The way Word writes a letter, with a link that Outlook sends through its own server first.
const outlook = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style>p.MsoNormal{margin:0;content:"Not me"}</style></head><body lang=EN-GB link="#0563C1"><!--[if gte mso 9]><xml><o:x/>Not me either</xml><![endif]--><div class=WordSection1>
<p class=MsoNormal><b><span style='font-size:14.0pt;font-family:"Segoe UI",sans-serif;color:#1F3864'>Tilda O&#8217;Brien-Nu&ntilde;ez<o:p></o:p></span></b></p>
<p class=MsoNormal><span style='font-size:10.0pt;font-family:"Segoe UI",sans-serif;color:#595959'>Senior Kettle Whisperer | Hot Drinks</span></p>
<p class=MsoNormal><b><span style='font-size:10.0pt'>Copper &amp; Steam Ltd</span></b></p>
<p class=MsoNormal><span style='font-size:9.0pt'>12 Boiler Row, Leeds LS1 4AB</span></p>
<p class=MsoNormal><span style='font-size:9.0pt'>T +44 (0)113 496 0101 &nbsp;|&nbsp; M: 07700 900 456 &nbsp;|&nbsp; F: 0113 496 0102</span></p>
<p class=MsoNormal><a href="https://eur01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fwww.coppersteam.example%2F&amp;data=05">www.coppersteam.example</a> | <a href="mailto:tilda@coppersteam.example?subject=Hi">tilda@coppersteam.example</a></p>
<p class=MsoNormal><img width=120 height=40 src="cid:image001.png@01D" alt="Copper &amp; Steam Ltd"><img width=1 height=1 src="https://track.example/x.gif"></p></div></body></html>`;

describe("a signature of another program", () => {
  it("is read from what Word writes", () => {
    const reading = readSignature(outlook);
    expect(at(reading, "details.fullName")).toEqual(["Tilda O’Brien-Nuñez"]);
    expect(at(reading, "details.jobTitle")).toEqual(["Senior Kettle Whisperer"]);
    expect(at(reading, "details.department")).toEqual(["Hot Drinks"]);
    expect(at(reading, "details.company")).toEqual(["Copper & Steam Ltd"]);
    expect(at(reading, "details.address")).toEqual(["12 Boiler Row, Leeds LS1 4AB"]);
    expect(at(reading, "details.phone")).toEqual(["+44 (0)113 496 0101"]);
    expect(at(reading, "details.mobile")).toEqual(["07700 900 456"]);
    expect(at(reading, "details.email")).toEqual(["tilda@coppersteam.example"]);
    expect(at(reading, "details.website")).toEqual(["https://www.coppersteam.example"]);
    // A fax number has no place here. It is shown and not lost without a word.
    expect(at(reading, "")).toEqual(["F: 0113 496 0102"]);
    expect(reading.lost).toBe(1);
    expect(reading.style.fontFamily).toContain("Segoe UI");
  });

  it("is read from plain words", () => {
    const reading = readSignature("Bo Marlowe\nChief Biscuit Officer at Crumb & Co\n+44 1632 960 001\nbo@crumb.example\nwww.crumb.example\n3 Oven Street, Hull");
    expect(at(reading, "details.fullName")).toEqual(["Bo Marlowe"]);
    expect(at(reading, "details.jobTitle")).toEqual(["Chief Biscuit Officer"]);
    expect(at(reading, "details.company")).toEqual(["Crumb & Co"]);
    expect(at(reading, "details.phone")).toEqual(["+44 1632 960 001"]);
    expect(at(reading, "details.website")).toEqual(["crumb.example"]);
    expect(at(reading, "details.address")).toEqual(["3 Oven Street, Hull"]);
  });

  it("is read from our own words", () => {
    const reading = readSignature(renderPlainText(wren()));
    const back = takeOver(blankConfig(), reading.pieces, reading.socials);
    const { fullName, jobTitle, company, email, phone, address } = wren().details;
    expect(back.details).toMatchObject({ fullName, jobTitle, company, email, phone, address, website: "pigeon.example" });
    expect(reading.socials.map((one) => one.network)).toEqual(["linkedin", "instagram"]);
    const all = readSignature(renderPlainText(full()));
    expect(at(all, "cta.url")).toEqual([full().cta.url]);
    expect(at(all, "meeting.url")).toEqual([full().meeting.url]);
    expect(at(all, "whatsapp.number")).toEqual(["+447700900123"]);
  });

  it("takes broken addresses as they are", () => {
    expect(at(readSignature('<a href="mailto:wren%FF@pigeon.example">Write</a> <a href="tel:%E0%A4%A">Call</a>'), "details.email")).toEqual(["wren%FF@pigeon.example"]);
  });

  it("never brings a script or a bad address along", () => {
    const reading = readSignature(`<script>alert(1)</script><p><b onclick="x()">Eve</b></p><a href="javascript:alert(1)">Click</a><img src="data:image/png;base64,AA" width="90" height="90">`);
    expect(JSON.stringify(reading)).not.toMatch(/alert|javascript|data:/);
    expect(reading.lost).toBe(1);
  });

  it("finds nothing in nothing", () => {
    for (const text of ["", "   ", "<div></div>", "<<<>>>", "<p>&nbsp;</p>"]) expect(readSignature(text).pieces.filter((one) => /\p{L}/u.test(one.text))).toEqual([]);
  });
});

it("finds the address behind the address", () => {
  expect(realAddress("https://www.google.com/url?q=https://pigeon.example/&sa=D")).toBe("https://pigeon.example/");
  expect(realAddress("https://eur01.safelinks.protection.outlook.com/?url=javascript%3Aalert(1)")).toMatch(/^https:\/\/eur01/);
  expect(realAddress("not an address")).toBe("not an address");
});

it("clears what belonged to the person before", () => {
  const next = takeOver(full(), [{ id: "0", path: "details.fullName", text: "Bo" }], []);
  expect(next.details).toMatchObject({ fullName: "Bo", phone: "", photoUrl: "", email: "" });
  expect(next.socials.some((one) => one.enabled)).toBe(false);
  expect([next.cta, next.meeting, next.banner, next.whatsapp, next.disclaimer].some((one) => one.enabled)).toBe(false);
  expect(next.disclaimer.text).toBe(full().disclaimer.text);
});

it("reads a contact card", () => {
  const reading = readCard(
    "BEGIN:VCARD\r\nVERSION:3.0\r\nN:Marlowe;Bo;;;\r\nFN:Bo Marlowe\r\nORG:Crumb \\, Co;Ovens\r\nTITLE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Chef de p=C3=A2tisserie\r\nTEL;TYPE=CELL,VOICE:+44 7700 900 321\r\nTEL;TYPE=WORK:+44 1632 960\r\n  001\r\nTEL;TYPE=FAX:+44 1632 960 009\r\nitem1.EMAIL;TYPE=INTERNET:bo@crumb.example\r\nADR;TYPE=WORK:;;3 Oven Street;Hull;;HU1 1AA;UK\r\nURL:https://www.linkedin.com/in/bo-marlowe-example\r\nURL:https://crumb.example\r\nEND:VCARD",
  );
  expect(Object.fromEntries(reading.pieces.map((one) => [one.path, one.text]))).toEqual({
    "details.fullName": "Bo Marlowe",
    "details.company": "Crumb , Co",
    "details.department": "Ovens",
    "details.jobTitle": "Chef de pâtisserie",
    "details.mobile": "+44 7700 900 321",
    "details.phone": "+44 1632 960 001",
    "details.email": "bo@crumb.example",
    "details.address": "3 Oven Street, Hull, HU1 1AA, UK",
    "details.website": "https://crumb.example",
  });
  expect(reading.socials).toEqual([{ network: "linkedin", url: "https://www.linkedin.com/in/bo-marlowe-example" }]);
});

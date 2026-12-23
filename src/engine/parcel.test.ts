import { describe, expect, it } from "vitest";
import { wren } from "./fixture";
import { filesFor, overview } from "./parcel";
import { renderPlainText, renderSignature } from "./render";
import { peopleOf, signatureFor, teamOf } from "./team";

const team = teamOf([["Name", "Title"], ['Zoë "Zo" <Ångström> & Co', "Baker"]]);
const [zoe] = peopleOf(team);
const config = signatureFor(wren(), team, zoe);

describe("the files of one person", () => {
  const files = filesFor(config, "en", zoe.name, "Zoë Ångström", { html: true, outlook: true, text: true });
  const [page] = files.map((file) => String(file.data));

  it("stand in folders by their kind", () => {
    expect(files.map((file) => file.name)).toEqual(["Zoë Ångström.html", "HTML/Zoë Ångström.html", "Outlook/Zoë Ångström.htm", "Outlook/Zoë Ångström.txt", "Text/Zoë Ångström.txt"]);
    expect(filesFor(config, "en", zoe.name, "Zoë", { html: false, outlook: false, text: false }).map((file) => file.name)).toEqual(["Zoë.html"]);
  });

  it("copy exactly what the editor copies", () => {
    const words = JSON.parse(/var words = (\{.*\});/.exec(page)?.[1] ?? "{}") as Record<string, string>;
    expect(words.html).toBe(renderSignature(config, { language: "en" }));
    expect(words.plain).toBe(renderPlainText(config, { language: "en" }));
    // And what is shown is the same.
    expect(page).toContain(`<div id="paper">${renderSignature(config, { language: "en" })}</div>`);
  });

  it("take every name as it is", () => {
    expect(page).toContain("<title>The signature of Zoë &quot;Zo&quot; &lt;Ångström&gt; &amp; Co</title>");
    expect(page).not.toContain("<Ångström>");
  });

  it("say what to do in every program, with nothing left open", () => {
    expect(page.match(/<details>/g)).toHaveLength(8);
    expect(page.replace(/<(style|script)>[\s\S]*?<\/\1>/g, "")).not.toMatch(/\{\w+\}/);
    expect(page).toContain("<strong>See all settings</strong>");
  });
});

it("shows all of them on one page", () => {
  const html = overview([{ name: "Zoë #1 & <Co>", stem: "Zoë #1", html: "<table></table>" }], "Signatures");
  const link = /href="([^"]*)"/.exec(html)?.[1] ?? "";
  expect(decodeURIComponent(new URL(link, "file:///C:/x/All.html").pathname)).toBe("/C:/x/Zoë #1.html");
  expect(html).toContain("Zoë #1 &amp; &lt;Co&gt;</a>");
});

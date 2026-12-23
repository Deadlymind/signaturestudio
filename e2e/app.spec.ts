// What people do with SignatureStudio, from the first look to the pasted signature.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { letterParts, pasteIntoMail, placesIn, saved, unzip, website, xlsx } from "./mail";
import { png } from "./samples";
import { overflow, settle, shoot, sizes, watch } from "./site";

const open = async (page: Page, address = "/editor/") => {
  await page.goto(address);
  await settle(page);
};
/** A field of the form, and a line of the signature in the letter. */
const field = (page: Page, label: string) => page.locator("#panel-body").getByLabel(label, { exact: true });
const line = (page: Page, path: string) => page.locator(`.canvas [data-field="${path}"]`);
const steps = (page: Page, name: "Undo" | "Redo") => page.locator(".toolbar-steps").getByRole("button", { name });
const toast = (page: Page, text: string | RegExp) => page.locator("[data-kit]").getByText(text).first();
const check = (page: Page, name: string) => page.locator(".checks-row button").filter({ hasText: name });
/** The menu behind the name of the signature. */
const choose = async (page: Page, entry: string) => {
  await page.locator(".toolbar-name").click();
  await page.getByRole("menuitem", { name: entry, exact: true }).click();
};
const pick = async (page: Page, button: Locator, file: { name: string; mimeType: string; buffer: Buffer }) => {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), button.click()]);
  await chooser.setFiles(file);
};
/** Somebody with everything in their lines that has gone wrong in other tools. */
const mara = async (page: Page) => {
  await field(page, "Full name").fill("Mara “Moor” O’Brien & Söhne <AG>");
  await field(page, "Job title").fill("Leitung Fähren & Fracht");
  await field(page, "Company").fill("Tidewater Ferries");
  await field(page, "Email").fill("mara.obrien+fracht@tidewater.example");
  await field(page, "Phone").fill("+49 (0)30 123456");
  await field(page, "Website").fill("tidewater.example/team?x=1&y=2");
  await field(page, "Address").fill("Kai 7, 20457 Hamburg");
  await field(page, "Address of the photo").fill("https://tidewater.example/mara.png");
  await field(page, "Address of the logo").fill("https://tidewater.example/logo.png");
  await page.getByRole("tab", { name: "Links" }).click();
  await field(page, "LinkedIn").fill("linkedin.com/in/mara-obrien-example");
  await field(page, "Instagram").fill("@tidewater.ferries.example");
  await page.getByRole("tab", { name: "Person" }).click();
};

test("the letter and the form write the same lines, and every step can be taken back", async ({ page }) => {
  const problems = watch(page);
  await open(page);
  await line(page, "details.fullName").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Mara O’Brien");
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  await page.keyboard.press("Enter");
  await expect(line(page, "details.fullName")).toHaveText("Mara O’Brien");
  await expect(page.locator(".toolbar-title")).toHaveText("Mara O’Brien");
  await field(page, "Job title").fill("Harbour pilot");
  await expect(line(page, "details.jobTitle")).toHaveText("Harbour pilot");
  await steps(page, "Undo").click();
  await expect(line(page, "details.jobTitle")).toHaveText("Head of Return Flights");
  // A whole name is one step, however many letters it has.
  await steps(page, "Undo").click();
  await expect(line(page, "details.fullName")).toHaveText("Wren Halloway");
  await expect(steps(page, "Undo")).toBeDisabled();
  await steps(page, "Redo").click();
  await steps(page, "Redo").click();
  await expect(line(page, "details.jobTitle")).toHaveText("Harbour pilot");
  // An emptied line does not leave a hole in the letter.
  await field(page, "Phone").fill("");
  await expect(line(page, "details.phone")).toHaveCount(0);
  await page.getByRole("radio", { name: "Compact" }).click();
  await expect(page.locator(".canvas .sig")).toContainText("Harbour pilot");
  expect(problems).toEqual([]);
});

test("what is pasted is what was shown, letter by letter and pixel by pixel", async ({ page, context }) => {
  const asked = await website(context);
  await open(page);
  await mara(page);
  await expect(check(page, "Pictures")).toContainText("2, all load and are sharp");
  await expect(check(page, "Details")).toContainText("Yours");
  await page.keyboard.press("Escape");
  await expect(page.locator(".canvas img")).toHaveCount(2);
  const shown = await placesIn(page.locator(".canvas .sig"));
  await shoot(page, "app-editor-own");
  await page.locator(".out-copy").click();
  await expect(toast(page, "Copied the signature")).toBeVisible();
  await page.getByRole("radio", { name: "HTML" }).click();
  const code = (await page.locator(".canvas-code").textContent()) ?? "";

  const { html, plain, mail, field: pasted } = await pasteIntoMail(context);
  expect(html).toBe(code);
  // Nothing of this app travels along, and nothing a mail program throws away.
  expect(html).not.toMatch(/signaturestudio|data-|class=|<style|<script|<!--|<div|flex|grid|javascript:|data:/i);
  expect(html.length).toBeLessThan(10_000);
  expect(plain).toContain("Mara “Moor” O’Brien & Söhne <AG>");
  expect(plain).toContain("+49 (0)30 123456");

  const links = await mail.evaluate((source) => {
    const page = new DOMParser().parseFromString(source, "text/html");
    return {
      text: page.body.textContent,
      links: Object.fromEntries([...page.links].map((one) => [one.textContent?.trim() || one.querySelector("img")?.alt, one.getAttribute("href")])),
      pictures: [...page.images].map((one) => ({ src: one.src, width: one.getAttribute("width"), alt: one.alt })),
      tables: [...page.querySelectorAll("table")].map((one) => `${one.getAttribute("role")} ${one.getAttribute("cellpadding")} ${one.getAttribute("cellspacing")} ${one.getAttribute("border")}`),
    };
  }, html);
  expect(links.text).toContain("Mara “Moor” O’Brien & Söhne <AG>");
  expect(links.links).toMatchObject({
    // The zero in brackets is only dialled inside the country.
    "+49 (0)30 123456": "tel:+4930123456",
    "mara.obrien+fracht@tidewater.example": "mailto:mara.obrien+fracht@tidewater.example",
    "tidewater.example/team?x=1&y=2": "https://tidewater.example/team?x=1&y=2",
    LinkedIn: "https://linkedin.com/in/mara-obrien-example",
    Instagram: "https://www.instagram.com/tidewater.ferries.example",
  });
  expect(links.pictures).toEqual([
    { src: "https://tidewater.example/mara.png", width: "96", alt: "Mara “Moor” O’Brien & Söhne <AG>" },
    { src: "https://tidewater.example/logo.png", width: "96", alt: "Tidewater Ferries" },
  ]);
  expect(new Set(links.tables)).toEqual(new Set(["presentation 0 0 0"]));

  // Drawn on its own, and after it was pasted into a field, everything stands where it stood in the letter.
  await expect(pasted.locator("img")).toHaveCount(2);
  await mail.waitForLoadState("networkidle");
  await shoot(mail, "app-pasted");
  const near = (there: Awaited<ReturnType<typeof placesIn>>) => {
    expect(there.map((one) => one.what)).toEqual(shown.map((one) => one.what));
    for (const [i, { what, box }] of there.entries()) for (const [k, n] of box.entries()) expect(Math.abs(n - shown[i].box[k]), `${what}: ${box} instead of ${shown[i].box}`).toBeLessThanOrEqual(1);
  };
  near(await placesIn(pasted));
  await mail.setContent(`<body style="margin:0;width:564px">${html}</body>`, { waitUntil: "load" });
  near(await placesIn(mail.locator("body")));
  expect(new Set(asked)).toEqual(new Set(["/mara.png", "/logo.png"]));
});

test("the pictures of the example stay here", async ({ page, context }) => {
  await open(page);
  await expect(page.locator(".canvas img")).toHaveCount(2);
  await expect(check(page, "Pictures")).toContainText("Example");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(toast(page, "Without the pictures of the example.")).toBeVisible();
  const { html, plain } = await pasteIntoMail(context);
  expect(html).not.toMatch(/<img|signaturestudio/);
  expect(html).toContain("Pigeon &amp; Daughters");
  expect(plain).toContain("Pigeon & Daughters");
});

test("a letter to oneself, a web page and the folder of Outlook hold the same signature", async ({ page }) => {
  await open(page);
  await field(page, "Full name").fill("Mara O’Brien");
  await field(page, "Email").fill("mara@tidewater.example");
  await field(page, "Phone").fill("030 / 123-456");
  // A picture that is only on this device cannot be copied, but it can travel inside a file.
  await pick(page, page.getByRole("button", { name: "Choose a photo" }), png(600, 800, (x, y) => (y < 400 ? [30, 90, 200, 255] : [240, 200 - x / 10, 60, 255]), "me.png"));
  const dialog = page.getByRole("dialog", { name: "Prepare a picture" });
  await expect(dialog.getByRole("status")).toContainText("320 by 320 px");
  await shoot(page, "app-picture");
  await dialog.getByRole("button", { name: "Use it in the signature" }).click();
  await expect(page.locator(".canvas img[src^='data:']")).toHaveCount(1);
  await expect(check(page, "Pictures").locator(".level-stop")).toBeVisible();

  const ways = page.locator(".out-ways");
  const web = await saved(page, () => ways.getByRole("button", { name: "Download HTML" }).click());
  expect(web.name).toBe("Mara O’Brien.html");
  const file = web.bytes.toString("utf8");
  expect(file).toMatch(/^<!DOCTYPE html>/i);
  expect(file).toContain('href="tel:030123456"');
  expect(file).not.toMatch(/data:|signaturestudio/);

  const letter = await saved(page, () => ways.getByRole("button", { name: "A letter to yourself" }).click());
  expect(letter.name).toMatch(/\.eml$/);
  const { head, parts } = letterParts(letter.bytes.toString("latin1"));
  expect(head).toContain("X-Unsent: 1");
  expect(head).toContain("To: mara@tidewater.example");
  const [plain, html, photo] = parts;
  expect(parts).toHaveLength(3);
  expect(plain.head).toContain("text/plain");
  expect(plain.bytes.toString("utf8")).toContain("Mara O’Brien");
  expect(html.bytes.toString("utf8")).toContain('src="cid:photo@signature"');
  expect(photo.head).toMatch(/image\/(png|jpeg)[\s\S]*Content-ID: <photo@signature>/);
  expect(photo.bytes.length).toBeGreaterThan(500);

  const outlook = await saved(page, () => ways.getByRole("button", { name: "Files for classic Outlook" }).click());
  const files = unzip(outlook.bytes);
  const names = [...files.keys()];
  expect(names.slice(0, 2)).toEqual(["Mara O’Brien.htm", "Mara O’Brien.txt"]);
  expect(names[2]).toMatch(/^Mara O’Brien_files\/photo\.(png|jpg)$/);
  expect(files.get(names[2])).toEqual(photo.bytes);
  expect(files.get(names[0])?.toString("utf8")).toContain(`src="${encodeURIComponent("Mara O’Brien_files")}/photo.`);
  expect(files.get(names[1])?.subarray(2).toString("utf16le")).toContain("Mara O’Brien");
});

test("a reload finds everything as it was, and an old signature is opened", async ({ page }) => {
  await open(page);
  await field(page, "Full name").fill("Mara O’Brien");
  await page.getByRole("radio", { name: "Split" }).click();
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  await page.reload();
  await settle(page);
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  await expect(page.getByRole("radio", { name: "Split" })).toBeChecked();
  await choose(page, "Save");
  await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click();
  await expect(toast(page, "Saved “Mara O’Brien”")).toBeVisible();

  // Another browser, in which only the first version of this app was used.
  const context = await page.context().browser()?.newContext({ baseURL: new URL(page.url()).origin });
  if (!context) throw new Error("no browser");
  const old = await context.newPage();
  await old.goto("/privacy/");
  const config = {
    version: 1,
    templateId: "executive",
    details: { fullName: "Tilda O'Brien", pronouns: "she/her", jobTitle: "Senior Kettle Whisperer", department: "Hot Drinks", company: "Copper & Steam", email: "tilda@coppersteam.example", phone: "+44 113 496 0101", mobile: "", website: "https://coppersteam.example", address: "", photoUrl: "", logoUrl: "", logoLinkUrl: "" },
    socials: [{ network: "github", url: "https://github.com/tilda-example", enabled: true }],
    whatsapp: { enabled: true, number: "+44 7700 900456", message: "Hi!", label: "Chat on WhatsApp" },
    cta: { enabled: true, text: "Order a kettle", url: "https://coppersteam.example", variant: "outline", radius: 6 },
    meeting: { enabled: false, text: "Book a meeting", url: "" },
    banner: { enabled: false, imageUrl: "", linkUrl: "", alt: "", width: 480 },
    disclaimer: { enabled: false, text: "Private." },
    style: { accentColor: "#0f766e", textColor: "#1F2937", mutedColor: "#6B7280", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 13, nameSize: 18, photoSize: 88, photoShape: "rounded", logoWidth: 120, alignment: "left", spacing: 10, socialIconStyle: "text", socialIconSize: 20, contactLabelStyle: "word" },
  };
  const before = {
    "signaturestudio:current:v1": JSON.stringify({ config, activeId: "one" }),
    "signaturestudio:sample-fields:v1": "[]",
    "signaturestudio:saved:v1": JSON.stringify([
      { id: "one", name: "Kettles", updatedAt: "2025-03-01T08:00:00.000Z", config },
      { id: "two", name: "Teapots", updatedAt: "2025-02-01T08:00:00.000Z", config: { ...config, details: { ...config.details, fullName: "Tilda, teapots" } } },
    ]),
  };
  await old.evaluate((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
  }, before);
  await open(old);
  await expect(field(old, "Full name")).toHaveValue("Tilda O'Brien");
  await expect(old.locator(".toolbar-title")).toHaveText("Kettles");
  await expect(old.locator(".canvas .sig")).toContainText("Order a kettle");
  await expect(old.getByRole("radio", { name: "Executive" })).toBeChecked();
  await choose(old, "Saved signatures");
  await expect(old.locator(".shelf > li")).toHaveCount(2);
  await shoot(old, "app-shelf");
  await old.getByRole("button", { name: "Open Teapots" }).click();
  await expect(field(old, "Full name")).toHaveValue("Tilda, teapots");
  // The first version finds its own things untouched.
  expect(await old.evaluate((keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])), Object.keys(before))).toEqual(before);
  await context.close();
});

test("signatures are saved, renamed, deleted and brought back", async ({ page, context }) => {
  await open(page);
  await field(page, "Full name").fill("Mara O’Brien");
  await page.keyboard.press("ControlOrMeta+s");
  const name = page.getByRole("dialog").getByLabel("Name");
  await name.fill("Office");
  await name.press("Enter");
  await expect(page.locator(".toolbar-title")).toHaveText("Office");
  await choose(page, "New signature");
  await expect(field(page, "Full name")).toBeFocused();
  await expect(field(page, "Full name")).toHaveValue("");
  await expect(check(page, "Details")).toContainText("Incomplete");
  // Nothing at all does not push away what lies on the clipboard, and the layouts can still be told apart.
  await page.evaluate(() => navigator.clipboard.writeText("something better"));
  await page.locator(".out-copy").click();
  await expect(toast(page, "Your signature is still empty")).toBeVisible();
  expect((await pasteIntoMail(context)).plain).toBe("something better");
  await expect(page.locator(".choice").first()).toContainText("Wren Halloway");
  await shoot(page, "app-new");
  await field(page, "Full name").focus();
  await page.keyboard.type("Private Mara");
  await choose(page, "Saved signatures");
  const shelf = page.getByRole("dialog", { name: "Saved signatures" });
  await shelf.getByRole("button", { name: "Delete Office" }).click();
  await expect(shelf).toContainText("Nothing is saved yet.");
  await page.getByRole("button", { name: "Undo", exact: true }).last().click();
  await shelf.getByRole("button", { name: "Open", exact: true }).click();
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  // Opening it put the other one away. One step back, and it is there again.
  await steps(page, "Undo").click();
  await expect(field(page, "Full name")).toHaveValue("Private Mara");
});

test("nobody sends the lines of the example unawares", async ({ page, context }) => {
  await website(context);
  await open(page);
  // Whoever only looks round is left alone.
  await page.locator(".out-copy").click();
  await expect(toast(page, "Copied the signature")).toBeVisible();
  for (const [label, text] of [["Full name", "Mara O’Brien"], ["Job title", "Harbour pilot"], ["Company", "Tidewater"], ["Email", "mara@tidewater.example"], ["Phone", "+49 (0)30 123456"], ["Website", "tidewater.example"], ["Address", ""], ["Address of the photo", ""], ["Address of the logo", ""]]) await field(page, label).fill(text);
  // Every line is her own now. The two networks are not.
  await expect(check(page, "Details")).toContainText("Yours");
  await expect(page.locator(".out .trouble")).toHaveText("These networks lead to the pages of the example: LinkedIn, Instagram.");
  await page.locator(".out-copy").click();
  await expect(toast(page, "Copied, but look at this first")).toBeVisible();
  await check(page, "Links").click();
  await page.getByRole("button", { name: "Take them out" }).click();
  await expect(page.locator(".canvas .sig")).not.toContainText("LinkedIn");
  await expect(page.locator(".out .trouble")).toHaveCount(0);
  await page.locator(".out-copy").click();
  await expect(toast(page, "Copied the signature")).toBeVisible();
  const { html } = await pasteIntoMail(context);
  expect(html).not.toMatch(/pigeon|wren|example\/sample/i);
});

test("the checks say what is wrong, and repair it", async ({ page, context }) => {
  await website(context);
  await open(page);
  await mara(page);
  await field(page, "Website").fill("http://tidewater.example");
  await check(page, "Links").click();
  await page.getByRole("button", { name: "Use https" }).click();
  await expect(field(page, "Website")).toHaveValue("https://tidewater.example");
  await field(page, "Address of the photo").fill("https://tidewater.example/gone.png");
  await expect(check(page, "Pictures").locator(".level-stop")).toBeVisible();
  await check(page, "Pictures").click();
  await expect(page.locator(".checks-more")).toContainText("nobody can load it");
  await page.getByRole("tab", { name: "Extras" }).click();
  await page.getByRole("button", { name: "Show me where" }).click();
  await expect(field(page, "Address of the photo")).toBeFocused();
  // A pale colour is measured, and a darker one of the same kind is offered.
  await page.getByRole("tab", { name: "Look" }).click();
  const colour = field(page, "Another colour").last();
  await colour.fill("#F2C94C");
  await check(page, "Contrast").click();
  await expect(page.locator(".checks-more")).toContainText("is hard to read on white");
  await shoot(page, "app-checks");
  await page.getByRole("button", { name: /^Use #/ }).click();
  await expect(check(page, "Contrast").locator(".level-good")).toBeVisible();
  // Before it goes out, the button says it too.
  await expect(page.locator(".out .trouble")).toContainText("nobody can load it");
});

test("dark letters, narrow phones and letters without pictures can be tried", async ({ page, context }) => {
  await website(context);
  await open(page);
  await mara(page);
  const name = line(page, "details.fullName");
  await page.getByRole("radio", { name: "In the dark" }).click();
  const light = await name.evaluate((one) => getComputedStyle(one).color.match(/\d+/g)?.map(Number) ?? []);
  expect(Math.min(...light)).toBeGreaterThan(150);
  await page.getByRole("switch", { name: "Turn over every colour, as some programs do" }).click();
  await shoot(page, "app-dark");
  await page.getByRole("radio", { name: "Without pictures" }).click();
  await expect(page.locator(".canvas img")).toHaveCount(0);
  await expect(page.locator(".canvas .sig")).toContainText("Tidewater Ferries");
  await shoot(page, "app-blocked");
  await page.getByRole("radio", { name: "On a phone" }).click();
  await shoot(page, "app-narrow");
  expect(await overflow(page)).toEqual([]);
});

test("a signature speaks several languages", async ({ page, context }) => {
  await open(page);
  await page.getByRole("button", { name: "Languages", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Languages of this signature" });
  await dialog.getByLabel("Another language").selectOption({ label: "Deutsch" });
  await shoot(page, "app-languages");
  await dialog.getByRole("button", { name: "Add this version" }).click();
  await expect(page.locator(".panel-tongue")).toContainText("Deutsch");
  const title = field(page, "Job title");
  await expect(title).toHaveAttribute("placeholder", "Head of Return Flights");
  await title.fill("Leitung Rückflüge");
  await page.locator(".out-copy").click();
  const { html, mail } = await pasteIntoMail(context);
  expect(html).toContain("Leitung Rückflüge");
  expect(html).toContain("Tel.");
  await mail.close();
  await page.locator(".toolbar-tongues").getByRole("button", { name: "English" }).click();
  await expect(line(page, "details.jobTitle")).toHaveText("Head of Return Flights");
});

test("a signature in Arabic stays on its side when somebody writes into it", async ({ page, context }) => {
  // It stood on the right while it was the example, and jumped to the left with the first letter of a name.
  await page.addInitScript(() => localStorage.setItem("loadout.language", "ar"));
  await open(page);
  const photo = page.locator(".canvas .sig img").first();
  const place = async () => Math.round((await photo.boundingBox())?.x ?? 0);
  const before = await place();
  await page.locator('#panel-body [data-path="details.fullName"]').fill("ليلى منصور");
  await expect(line(page, "details.fullName")).toHaveText("ليلى منصور");
  expect(await place()).toBe(before);
  await shoot(page, "app-arabic");
  await page.locator(".out-copy").click();
  const { html } = await pasteIntoMail(context);
  expect(html).toContain("ليلى منصور");
  expect(html).toMatch(/^<table[^>]* dir="rtl"[^>]*>\s*<tr><td align="right"/);
});

test("a banner ends on its day", async ({ page, context }) => {
  await website(context);
  await open(page);
  await page.getByRole("tab", { name: "Extras" }).click();
  await page.getByRole("switch", { name: "Banner" }).click();
  await field(page, "Address of the picture").fill("https://tidewater.example/logo.png");
  await expect(page.locator('.canvas [data-part="banner"]')).toHaveCount(1);
  // Typed key by key, the field stays in use to the end. Undo shows the day before again, and half a date does not stay.
  const until = field(page, "Last day");
  await until.focus();
  await page.keyboard.type("12312030");
  await expect(until).toHaveValue("2030-12-31");
  await expect(until).toBeFocused();
  await page.waitForTimeout(1000);
  await until.fill("2031-01-15");
  await page.locator(".toolbar-steps").getByRole("button", { name: "Undo" }).click();
  await expect(until).toHaveValue("2030-12-31");
  await until.focus();
  await page.keyboard.press("Backspace");
  await expect(until).toHaveValue("");
  await page.locator(".toolbar-state").click();
  await expect(until).toHaveValue("2030-12-31");
  await page.getByRole("button", { name: "Remove the last day" }).click();
  await expect(until).toHaveValue("");
  await expect(until).toBeFocused();
  const day = (from: number) => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
  await field(page, "Last day").fill(day(3));
  const reminder = await saved(page, () => page.getByRole("button", { name: "Save a reminder" }).click());
  expect(reminder.name).toMatch(/\.ics$/);
  expect(reminder.bytes.toString("utf8")).toContain(`DTSTART;VALUE=DATE:${day(4).replaceAll("-", "")}`);
  await shoot(page, "app-banner");
  await field(page, "Last day").fill(day(-1));
  await expect(page.locator('.canvas [data-part="banner"]')).toHaveCount(0);
  await page.locator(".out-copy").click();
  expect((await pasteIntoMail(context)).html).not.toContain("logo.png");
});

test("a signature from an old letter is copied, read and taken over", async ({ page, context }) => {
  await website(context);
  // As Outlook writes it: paragraphs with a class, sizes in points, a picture with a link around it.
  const letter = await context.newPage();
  await letter.setContent(`<body><p>See you on Thursday.</p><div id="old">
    <p class="MsoNormal" style="margin:0cm;font-size:11pt;font-family:Calibri,sans-serif"><b><span style="font-size:14.0pt;color:#1F4E79">Mara O’Brien</span></b></p>
    <p class="MsoNormal" style="margin:0cm;font-size:11pt;font-family:Calibri,sans-serif"><span style="color:#1F4E79">Leitung Fracht</span> | Tidewater Ferries GmbH</p>
    <p class="MsoNormal" style="margin:0cm;font-size:11pt;font-family:Calibri,sans-serif">Tel. +49 (0)40 555 0172 | Mobil: +49 170 5550172</p>
    <p class="MsoNormal" style="margin:0cm;font-size:11pt;font-family:Calibri,sans-serif"><a href="mailto:mara@tidewater.example">mara@tidewater.example</a> | <a href="https://tidewater.example/">www.tidewater.example</a></p>
    <p class="MsoNormal" style="margin:0cm;font-size:11pt;font-family:Calibri,sans-serif"><a href="https://www.linkedin.com/in/mara-obrien-example"><span>LinkedIn</span></a></p></div></body>`);
  await letter.evaluate(() => getSelection()?.selectAllChildren(document.getElementById("old") as HTMLElement));
  await letter.keyboard.press("ControlOrMeta+c");
  await open(page);
  // It can be pasted anywhere on the page, without opening anything first.
  await page.locator(".toolbar-state").click();
  await page.keyboard.press("ControlOrMeta+v");
  const dialog = page.getByRole("dialog", { name: "Read a signature you already have" });
  await expect(dialog.locator(".pieces")).toContainText("Mara O’Brien");
  await shoot(page, "app-read");
  await dialog.getByRole("button", { name: "Use these lines" }).click();
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  await expect(field(page, "Job title")).toHaveValue("Leitung Fracht");
  await expect(field(page, "Company")).toHaveValue("Tidewater Ferries GmbH");
  await expect(field(page, "Phone")).toHaveValue("+49 (0)40 555 0172");
  await expect(field(page, "Mobile")).toHaveValue("+49 170 5550172");
  await expect(field(page, "Email")).toHaveValue("mara@tidewater.example");
  await page.getByRole("tab", { name: "Links" }).click();
  await expect(field(page, "LinkedIn")).toHaveValue("https://www.linkedin.com/in/mara-obrien-example");
  await steps(page, "Undo").click();
  await page.getByRole("tab", { name: "Person" }).click();
  await expect(field(page, "Full name")).toHaveValue("Wren Halloway");
});

test("a settings file opens again, and a wrong file says so", async ({ page }) => {
  await open(page);
  await field(page, "Full name").fill("Mara O’Brien");
  const file = await saved(page, () => choose(page, "Save a settings file"));
  expect(file.name).toBe("Mara O’Brien.json");
  await choose(page, "New signature");
  await expect(field(page, "Full name")).toHaveValue("");
  const pickFile = async (sample: { name: string; mimeType: string; buffer: Buffer }) => {
    await page.locator(".toolbar-name").click();
    await pick(page, page.getByRole("menuitem", { name: "Open a file" }), sample);
  };
  await pickFile({ name: "mara.json", mimeType: "application/json", buffer: file.bytes });
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  await pickFile({ name: "shopping.json", mimeType: "application/json", buffer: Buffer.from('{"milk":2}') });
  await expect(toast(page, "The file could not be opened")).toBeVisible();
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
});

test("the keyboard is enough", async ({ page, context }) => {
  await open(page);
  const reach = async (target: Locator, most = 40) => {
    for (let i = 0; i < most; i += 1) {
      await page.keyboard.press("Tab");
      if (await target.evaluate((one) => one === document.activeElement)) return;
    }
    throw new Error(`not reached: ${target}`);
  };
  await reach(page.locator(".toolbar-name"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Save", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(field(page, "Full name")).toBeFocused();
  await page.keyboard.type("Mara O’Brien");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Harbour pilot");
  for (let i = 0; i < 2; i += 1) await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("tab", { name: "Person" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Links" })).toBeFocused();
  await reach(page.locator('.canvas [data-field="details.jobTitle"]'));
  await page.keyboard.press("End");
  await page.keyboard.type(", north pier");
  await page.keyboard.press("Enter");
  await reach(page.locator(".strip-row input").first());
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Modern" }).last()).toBeChecked();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(toast(page, "Copied the signature")).toBeVisible();
  const { plain } = await pasteIntoMail(context);
  expect(plain.split("\n").slice(0, 2)).toEqual(["Mara O’Brien", "Harbour pilot, north pier"]);
});

test("a contrast theme of Windows still shows what is chosen, and every colour", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", forcedColors: "active" });
  await open(page);
  const papers = (parts: Locator) => parts.evaluateAll((all) => all.map((one) => getComputedStyle(one).backgroundColor));
  const [chosen] = await papers(page.locator(".canvas-bar .segments :checked + span"));
  expect([chosen]).not.toEqual(await papers(page.locator("body")));
  await page.getByRole("tab", { name: "Look" }).click();
  expect(new Set(await papers(page.locator(".inks label span"))).size).toBe(8);
  await shoot(page, "app-contrast");
});

test("a list of people becomes a ZIP with a page for everybody", async ({ page, context }) => {
  const problems = watch(page);
  await website(context);
  await open(page);
  await field(page, "Company").fill("Tidewater Ferries");
  await field(page, "Website").fill("https://tidewater.example");
  await field(page, "Address of the logo").fill("https://tidewater.example/logo.png");
  await page.getByRole("radio", { name: "Corporate" }).last().click();
  await page.getByRole("tab", { name: "Links" }).click();
  await field(page, "LinkedIn").fill("linkedin.com/company/tidewater-ferries-example");
  await field(page, "Instagram").fill("@tidewater.ferries.example");
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  await page.getByRole("link", { name: "Team", exact: true }).click();
  await settle(page);
  // Excel on a German computer: semicolons, umlauts, and numbers that have lost their zero.
  const list = "\uFEFFName;Position;E-Mail;Telefon;Kostenstelle\r\nMara O’Brien;Leitung Fracht;mara@tidewater.example;+49 40 555 0172;4711\r\nBjörn “Bo” Großmann;Kapitän & Lotse;bjoern@tidewater.example;+49 40 555 0173;4712\r\nZoë Quist;Tickets;mara@tidewater.example;+49 40 555 0174;4711\r\n";
  await pick(page, page.getByRole("button", { name: "Open a list" }), { name: "Fähren.csv", mimeType: "text/csv", buffer: Buffer.from(list) });
  await expect(toast(page, "Opened 3 people")).toBeVisible();
  await expect(page.locator(".people-line")).toHaveCount(3);
  await expect(page.locator(".people-wrong")).toContainText("2 people to look at");
  await page.locator(".people-line").filter({ hasText: "Björn" }).click();
  const card = page.locator(".card");
  await expect(card.locator(".sig").first()).toContainText("Kapitän & Lotse");
  await expect(card.locator(".sig").first()).toContainText("Tidewater Ferries");
  await shoot(page, "app-team");
  await card.getByRole("radio", { name: "In the dark" }).click();
  await expect(card.locator(".card-paper")).toHaveCSS("background-color", "rgb(31, 31, 31)");
  await page.locator(".people-line").filter({ hasText: "Zoë" }).click();
  await page.locator(".people-fields").getByLabel("Email", { exact: true }).fill("zoe@tidewater.example");
  await expect(page.locator(".people-wrong")).toHaveCount(0);
  // The next person lies on the same paper.
  await expect(card.locator(".card-paper")).toHaveCSS("background-color", "rgb(31, 31, 31)");
  await page.getByRole("switch", { name: "Files for classic Outlook, too" }).click();
  await page.getByRole("switch", { name: "Plain text, too" }).click();
  await shoot(page, "app-team-dark-paper", true);

  // The address in the design is the only thing nobody has changed, and it would go out three times.
  const said = "Still from the example: address.";
  await expect(page.locator(".envelope .trouble")).toHaveText(said);
  await expect(card).not.toContainText(said);
  const zip = await saved(page, () => page.getByRole("button", { name: "Save the ZIP" }).click());
  await expect(page.locator("[data-kit]").getByText(said)).toBeVisible();
  expect(zip.name).toBe("Signatures Fähren.zip");
  const files = unzip(zip.bytes);
  const people = ["Mara O’Brien", "Björn “Bo” Großmann", "Zoë Quist"];
  expect([...files.keys()]).toEqual(["All signatures.html", ...people.flatMap((one) => [`${one}.html`, `Outlook/${one}.htm`, `Outlook/${one}.txt`, `Text/${one}.txt`])]);
  const texts = [...files].filter(([name]) => name.startsWith("Text/")).map(([, bytes]) => bytes.toString("utf8"));
  expect(texts[2]).toContain("zoe@tidewater.example");
  // Nobody gets a number that belongs to somebody else, and the cost centre stays in the list.
  expect(texts[2]).not.toMatch(/0172|0173|4711|wren@/);
  await page.keyboard.press("ControlOrMeta+z");

  // What a colleague sees who opens the page: no site around it, and a button that copies.
  const own = files.get(`${people[1]}.html`)?.toString("utf8") ?? "";
  const colleague = await context.newPage();
  const faults = watch(colleague);
  await colleague.route("https://colleague.example/**", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: own }));
  await colleague.goto("https://colleague.example/");
  await expect(colleague.getByRole("heading", { level: 1 })).toHaveText("The signature of Björn “Bo” Großmann");
  await colleague.getByText("Gmail", { exact: true }).click();
  await shoot(colleague, "app-page");
  await colleague.getByRole("button", { name: "Copy signature" }).click();
  await expect(colleague.getByRole("status")).toHaveText("Copied. Now paste it.");
  const { html, plain } = await pasteIntoMail(context);
  expect(html).toContain("Björn “Bo” Großmann");
  expect(html).toContain("Kapitän &amp; Lotse");
  expect(html).toContain('href="tel:+49405550173"');
  expect(plain).toContain("bjoern@tidewater.example");
  // The page shows the very same HTML that it copies.
  expect(own).toContain(`<div id="paper">${html}</div>`);
  expect(faults.filter((one) => !one.includes("favicon"))).toEqual([]);
  expect(problems).toEqual([]);
});

test("a workbook of Excel is opened, corrected and kept", async ({ page }) => {
  await open(page, "/team/");
  const book = xlsx([
    ["First name", "Surname", "Role", "Mobile", "Note"],
    ["Ada", "Tangye", "Engine & boiler", 447700900111, "on leave"],
    ["Ines", "Ruø", "Deck", "+44 7700 900222", ""],
  ]);
  await pick(page, page.getByRole("button", { name: "Open a list" }), { name: "crew.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: book });
  await expect(page.locator(".people-line").first()).toContainText("Ada Tangye");
  await page.getByText("What the columns are").click();
  const columns = page.locator(".columns");
  await expect(columns.getByLabel("Role", { exact: true })).toHaveValue("details.jobTitle");
  await expect(columns.getByLabel("Note", { exact: true })).toHaveValue("none");
  await shoot(page, "app-columns", true);
  await columns.getByLabel("Note", { exact: true }).selectOption({ label: "Department" });
  await expect(page.locator(".card .sig").first()).toContainText("on leave");
  await page.locator(".toolbar-steps").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".card .sig").first()).not.toContainText("on leave");
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.keyboard.type("Jo");
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  await page.reload();
  await settle(page);
  await expect(page.locator(".people-line")).toHaveCount(3);
  await expect(page.locator(".people-line").last()).toContainText("Jo");
  // Something that is no list is refused, and the list stays.
  await pick(page, page.locator(".team-open"), { name: "cat.csv", mimeType: "text/csv", buffer: png(20, 20).buffer });
  await expect(toast(page, "The file could not be opened")).toBeVisible();
  await expect(page.locator(".people-line")).toHaveCount(3);
});

test("a long list keeps the signature and the ZIP beside it", async ({ page }) => {
  await open(page, "/team/");
  await page.getByRole("button", { name: "Paste rows" }).click();
  const rows = Array.from({ length: 60 }, (_, i) => `Person ${i + 1}\tp${i + 1}@tidewater.example`);
  await page.getByRole("dialog").getByRole("textbox").fill(["Name\tEmail", ...rows].join("\n"));
  await page.getByRole("button", { name: "Use these rows" }).click();
  await expect(toast(page, "Opened 60 people")).toBeVisible();
  // The message lies over the end of the list until it is closed.
  await page.locator(".k-toast button").last().click();
  await expect(page.locator(".k-toast")).toHaveCount(0);
  // The last person and their signature are seen together, and the button is one turn of the wheel away.
  await page.getByRole("button", { name: "Show 20 more" }).click();
  await page.mouse.move(1000, 400);
  await page.mouse.wheel(0, -2000);
  await page.mouse.wheel(0, 480);
  await page.locator(".people-line").last().click();
  await expect(page.locator(".card h3")).toHaveText("Person 60");
  await expect(page.locator(".card h3")).toBeInViewport();
  await expect(page.locator(".people-fields")).toBeInViewport({ ratio: 1 });
  await shoot(page, "app-team-long");
  await page.mouse.wheel(0, 440);
  const save = page.getByRole("button", { name: "Save the ZIP" });
  await expect(save).toBeInViewport({ ratio: 1 });
  // Whoever clicks twice gets one ZIP.
  const files: string[] = [];
  page.on("download", (one) => files.push(one.suggestedFilename()));
  await save.dblclick();
  await expect(toast(page, "Saved 60 signatures")).toBeVisible();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Save the page to send" }).dblclick();
  await expect(toast(page, "Saved Person 60.html")).toBeVisible();
  await page.waitForTimeout(700);
  expect(files).toEqual(["Signatures.zip", "Person 60.html"]);
});

test("the front page writes the signature that the editor opens", async ({ page, context }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/");
  // Also on a low laptop nobody has to scroll to find out what can be done here.
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeInViewport({ ratio: 1 });
  const name = page.locator(".letter [data-field='details.fullName']");
  await name.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Mara O’Brien");
  await page.keyboard.press("Enter");
  await expect(page.locator(".pen")).toContainText("Mara");
  await expect(page.locator(".inbox .sig").first()).toContainText("Mara O’Brien");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Three inboxes, one signature" })).toBeFocused();
  await expect(page.locator(".mail-from").first()).toContainText("just now");
  await page.waitForTimeout(300);
  await shoot(page, "app-sent");
  await page.locator(".stamp").filter({ hasText: "Executive" }).click();
  await page.getByRole("radio", { name: "Bottle green" }).click();
  await page.locator(".after").getByRole("button", { name: "Copy signature" }).click();
  // Only the name is written here, so the number in it is still a stranger's.
  await expect(toast(page, "Still from the example: job title, company, email, phone, website, address.")).toBeVisible();
  const { html } = await pasteIntoMail(context);
  expect(html).toContain("Mara O’Brien");
  expect(html.toUpperCase()).toContain("#0F6B5C");
  await page.locator(".after").getByRole("link", { name: "Open in the editor" }).click();
  await expect(field(page, "Full name")).toHaveValue("Mara O’Brien");
  await expect(page.getByRole("radio", { name: "Executive" })).toBeChecked();
  expect(problems).toEqual([]);
});

test.describe("on a tablet", () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true });

  test("the form stays beside the letter, and covers nothing", async ({ page, context }) => {
    await open(page);
    // The signature, the layouts and the checks are there without scrolling.
    await expect(page.locator(".canvas .sig")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("radio", { name: "Classic" })).toBeInViewport();
    await expect(page.locator(".checks-row")).toBeInViewport({ ratio: 1 });
    await shoot(page, "app-tablet");
    // The last thing of the envelope, far down: a tap that something else would catch fails here.
    await page.locator(".out-ways button").last().scrollIntoViewIfNeeded();
    const cut = await page.locator(".out").evaluate((out) => {
      const box = out.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + 30, Math.max(box.top, 200) + 60);
      return { inside: out.contains(top), beside: document.querySelector(".panel")!.getBoundingClientRect().right <= box.left + 1 };
    });
    expect(cut).toEqual({ inside: true, beside: true });
    await page.locator(".out-copy").tap();
    await expect(toast(page, "Copied the signature")).toBeVisible();
    expect((await pasteIntoMail(context)).plain).toContain("Wren Halloway");
    // The form can still be written in, and a check leads to its field.
    await field(page, "Full name").fill("Mara O’Brien");
    await check(page, "Details").tap();
    await page.getByRole("button", { name: "Show me where" }).first().tap();
    await expect(page.locator("#panel-body :focus")).toBeVisible();
    // A message stands above the open check, not on its buttons.
    await page.locator(".toolbar-copy").tap();
    await expect(toast(page, "Copied, but look at this first")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.querySelector(".checks")!.getBoundingClientRect().top - Math.max(...[...document.querySelectorAll(".k-toast")].map((one) => one.getBoundingClientRect().bottom)))).toBeGreaterThan(0);
    await shoot(page, "app-tablet-checks");
    expect(await overflow(page)).toEqual([]);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: sizes.phone, hasTouch: true });

  test("a signature is written in the sheet and copied", async ({ page, context }) => {
    await open(page);
    await page.getByRole("tab", { name: "Person" }).tap();
    await field(page, "Full name").fill("Mara O’Brien");
    await shoot(page, "app-phone-sheet");
    await page.locator(".panel-close").tap();
    await expect(line(page, "details.fullName")).toHaveText("Mara O’Brien");
    await line(page, "details.jobTitle").tap();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Harbour pilot");
    await page.keyboard.press("Enter");
    await page.locator(".panel-copy").tap();
    await expect(toast(page, "Copied, but look at this first")).toBeVisible();
    await shoot(page, "app-phone-copied");
    const { plain } = await pasteIntoMail(context);
    expect(plain).toContain("Harbour pilot");
    expect(await overflow(page)).toEqual([]);
  });

  test("a team fits as well", async ({ page }) => {
    await open(page, "/team/");
    await page.getByRole("button", { name: "Try it with an example" }).tap();
    await page.locator(".people-line").nth(1).tap();
    await expect(page.locator(".people-fields .card .sig").first()).toContainText("Otis Plume");
    await page.locator(".people-fields .card").scrollIntoViewIfNeeded();
    await shoot(page, "app-team-phone");
    await shoot(page, "app-team-phone-whole", true);
    const zip = await saved(page, () => page.getByRole("button", { name: "Save the ZIP" }).tap());
    expect([...unzip(zip.bytes).keys()]).toHaveLength(5);
    expect(await overflow(page)).toEqual([]);
  });

  test("very large text leaves every button in the window", async ({ page }) => {
    for (const address of ["/", "/editor/", "/team/"]) {
      await open(page, address);
      // The same as "Very large" in the settings of the browser.
      await page.addStyleTag({ content: "html { font-size: 24px !important }" });
      expect(await overflow(page), address).toEqual([]);
    }
  });

  test("the smallest one shows every signature whole and at rest", async ({ page }) => {
    // With animations switched off two of them changed their size without end, and the page moved sideways in Arabic.
    await page.addInitScript(() => localStorage.setItem("loadout.language", "ar"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, "/");
    const signatures = page.locator(":is(.letter, .inbox-light, .inbox-dark, .anatomy-stage, .staff-card) .sig");
    await expect(signatures).toHaveCount(5);
    const cut = () => signatures.evaluateAll((all) => all.map((one) => [one.clientWidth, one.scrollWidth]).filter(([room, needed]) => needed > room + 1));
    await expect.poll(cut).toEqual([]);
    const changes = await page.evaluate(
      () =>
        new Promise<number>((done) => {
          let count = 0;
          const eye = new MutationObserver((list) => {
            count += list.length;
          });
          for (const one of document.querySelectorAll("[style*='--fit']")) eye.observe(one, { attributes: true, attributeFilter: ["style"] });
          setTimeout(() => done(count), 1000);
        }),
    );
    expect(changes).toBe(0);
    expect(await cut()).toEqual([]);
    // Nor does the address run over the edge of its envelope.
    const address = await page.locator(".address-lines").evaluate((lines) => {
      const paper = lines.closest<HTMLElement>(".envelope-paper");
      return paper && lines instanceof HTMLElement ? [lines.offsetLeft, paper.clientWidth - lines.offsetLeft - lines.scrollWidth, paper.clientHeight - lines.offsetTop - lines.offsetHeight] : [];
    });
    expect(address).toHaveLength(3);
    expect(Math.min(...address)).toBeGreaterThan(0);
    await page.locator(".inbox-light").scrollIntoViewIfNeeded();
    await shoot(page, "app-smallest");
    // Turned to its side it has room for all of them in their own size.
    await page.setViewportSize({ width: 640, height: 320 });
    await expect.poll(() => signatures.evaluateAll((all) => all.map((one) => one.parentElement?.style.getPropertyValue("--fit")))).toEqual(["1", "1", "1", "1", "1"]);
  });
});

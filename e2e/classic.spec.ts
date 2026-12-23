// A signature that goes from the classic design to the new one and back. Runs with both designs behind the real web server.
import { expect, type Page, test } from "@playwright/test";
import { button, listen, open, press, shows, stored } from "./both/steps";
import { website } from "./mail";

/** What the classic design has saved, letter by letter. */
const kept = async (page: Page) => {
  const all = await stored(page);
  return ["current", "sample-fields", "saved"].map((name) => all[`local signaturestudio:${name}:v1`]);
};
/** A field of the classic design, and one of the new design. */
const there = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const here = (page: Page, label: string) => page.locator("#panel-body").getByLabel(label, { exact: true });
const offer = (page: Page) => page.getByText("You also changed this in the classic design.");
const saveThere = async (page: Page, name: string) => {
  await there(page, "Name").fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
};
const shelf = async (page: Page) => {
  await page.locator(".toolbar-name").click();
  await page.getByRole("menuitem", { name: "Saved signatures" }).click();
  return page.getByRole("dialog", { name: "Saved signatures" });
};
const shoot = (page: Page, name: string) => page.screenshot({ path: `../.shots/classic-${name}.jpg`, type: "jpeg", quality: 82 });

test("a signature goes on in the other design, and each design keeps its own", async ({ page }) => {
  const faults = listen(page);
  await open(page, "/editor/", "classic");
  await there(page, "Full name").fill("Mara O’Brien & Söhne");
  await there(page, "Email address").fill("mara@tidewater.example");
  await there(page, "Phone").fill("+49 (0)30 123456");
  await page.getByRole("button", { name: "Save signature" }).click();
  await saveThere(page, "Office");
  await expect.poll(async () => (await kept(page))[0]).toMatch(/Söhne.*"activeId":"/);
  await shoot(page, "1-made");
  const first = await kept(page);

  // In the new design it is open at once, under its name.
  await open(page, "/editor/", "new");
  await expect(here(page, "Full name")).toHaveValue("Mara O’Brien & Söhne");
  await expect(here(page, "Phone")).toHaveValue("+49 (0)30 123456");
  await expect(page.locator(".toolbar-title")).toHaveText("Office");
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  // What the example over there has left in it is not taken for her own: words, networks, button and pictures.
  for (const text of ["Still from the example: job title, company, website, address.", "Button: it still leads to the example.", "Still from the example: Photo.", "Still from the example: Logo."]) {
    await expect(page.locator(".trouble").getByText(text, { exact: true })).toBeVisible();
  }
  await shoot(page, "2-opened");
  // What changes in the first second after opening counts as the work of the page.
  await page.waitForTimeout(1200);
  await here(page, "Job title").fill("Changed in the new design");
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.getByText("Saved “Office”")).toBeVisible();
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  expect(await kept(page), "the classic design keeps its own").toEqual(first);

  // Back in the classic design nothing has changed, and looking at it there makes no news here.
  await open(page, "/editor/", "classic");
  await expect(there(page, "Full name")).toHaveValue("Mara O’Brien & Söhne");
  await expect(there(page, "Job title")).toHaveValue("Head of Partnerships");
  await page.waitForTimeout(900);
  expect(await kept(page)).toEqual(first);
  await open(page, "/editor/", "new");
  await expect(here(page, "Job title")).toHaveValue("Changed in the new design");
  await page.waitForTimeout(900);
  await expect(offer(page)).toHaveCount(0);

  // Changed there once more, and saved under another name: it is offered here, once.
  await open(page, "/editor/", "classic");
  await there(page, "Phone").fill("+49 40 555 0172");
  await page.getByRole("button", { name: /^Office/ }).click();
  await page.getByRole("menuitem", { name: "Save as new…" }).click();
  await saveThere(page, "Harbour");
  await expect.poll(async () => (await kept(page))[2]).toContain("Harbour");
  await page.waitForTimeout(600);
  const second = await kept(page);
  await open(page, "/editor/", "new");
  await expect(here(page, "Job title")).toHaveValue("Changed in the new design");
  await expect(offer(page)).toBeVisible();
  await shoot(page, "3-offered");
  await page.getByRole("button", { name: "Open that version" }).click();
  await expect(here(page, "Phone")).toHaveValue("+49 40 555 0172");
  await expect(here(page, "Job title")).toHaveValue("Head of Partnerships");
  await expect(page.locator(".toolbar-title")).toHaveText("Harbour");
  // What was open here is one step back.
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect(here(page, "Job title")).toHaveValue("Changed in the new design");
  await expect((await shelf(page)).locator(".shelf > li")).toHaveCount(2);
  await shoot(page, "4-shelf");
  await page.keyboard.press("Escape");
  await expect(page.locator(".toolbar-state")).toHaveText("Kept in this browser");
  await page.reload();
  await expect(here(page, "Job title")).toHaveValue("Changed in the new design");
  await page.waitForTimeout(900);
  await expect(offer(page)).toHaveCount(0);
  await expect((await shelf(page)).locator(".shelf > li")).toHaveCount(2);
  expect(await kept(page)).toEqual(second);
  expect(faults).toEqual([]);
});

test("the button leaves nothing behind that was just typed", async ({ page, context }) => {
  await website(context);
  const faults = listen(page);
  const asked: string[] = [];
  page.on("dialog", (dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  });
  await open(page, "/editor/", "classic");
  await there(page, "Profile photo URL").fill("https://tidewater.example/mara.png");
  await there(page, "Full name").press("ControlOrMeta+a");
  await page.keyboard.type("Mara O’Brien", { delay: 30 });
  await press(page, "classic");
  await expect(here(page, "Full name")).toHaveValue("Mara O’Brien");
  await expect(here(page, "Address of the photo")).toHaveValue("https://tidewater.example/mara.png");
  await press(page, "new");
  await expect(there(page, "Full name")).toHaveValue("Mara O’Brien");
  await expect(there(page, "Profile photo URL")).toHaveValue("https://tidewater.example/mara.png");
  expect(asked).toEqual([]);
  expect(faults).toEqual([]);
});

test("where the browser keeps nothing, the button opens a tab of its own", async ({ page, context }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("No room is left.", "QuotaExceededError");
    };
  });
  await open(page, "/editor/", "classic");
  await there(page, "Full name").fill("Mara O’Brien");
  await expect(page.getByText("Browser storage is unavailable")).toBeVisible();
  const opened = context.waitForEvent("page");
  await button(page, "classic").first().click();
  const tab = await opened;
  await shows(tab, "new");
  await expect(there(page, "Full name")).toHaveValue("Mara O’Brien");
});

test("only the button that says so deletes the signatures of the classic design", async ({ page }) => {
  const faults = listen(page);
  await open(page, "/editor/", "classic");
  await there(page, "Full name").fill("Mara O’Brien");
  await page.getByRole("button", { name: "Save signature" }).click();
  await saveThere(page, "Office");
  await expect.poll(async () => (await kept(page))[0]).toContain('"activeId":"');
  const first = await kept(page);

  await open(page, "/editor/", "new");
  await (await shelf(page)).getByRole("button", { name: "Delete Office" }).click();
  await expect(page.getByText("Nothing is saved yet.")).toBeVisible();
  await page.reload();
  // Deleted here, it stays there, and it does not come back here either.
  await expect(await shelf(page)).toContainText("Nothing is saved yet.");
  expect(await kept(page)).toEqual(first);

  await page.goto("/privacy/");
  await expect(page.getByText("There is a signature you were working on.")).toBeVisible();
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("Nothing of yours is saved in this browser.")).toBeVisible();
  expect(await kept(page)).toEqual([undefined, undefined, undefined]);
  await open(page, "/editor/", "classic");
  await expect(there(page, "Full name")).toHaveValue("Avery Morgan");
  expect(faults).toEqual([]);
});

test("phone numbers and addresses of the classic design lead where they should", async ({ page }) => {
  const faults = listen(page);
  await open(page, "/editor/", "classic");
  await there(page, "Phone").fill("+49-(0)30 123456");
  await there(page, "Mobile").fill("0800 FLOWERS");
  await there(page, "Website").fill("tidewater.example/our harbour");
  await there(page, "Email address").fill("mara?press@tidewater.example");
  const frame = page.locator('iframe[title="Your email signature"]').first();
  const links = () => frame.evaluate((one) => [...((one as HTMLIFrameElement).contentDocument?.querySelectorAll("a") ?? [])].map((link) => link.getAttribute("href") ?? ""));
  // The 0 in brackets is not dialled from abroad, letters stand for the keys they are printed on, and nothing is cut off.
  for (const link of ["tel:+4930123456", "tel:08003569377", "https://tidewater.example/our%20harbour", "mailto:mara%3Fpress@tidewater.example"]) await expect.poll(links).toContain(link);
  expect(faults).toEqual([]);
});

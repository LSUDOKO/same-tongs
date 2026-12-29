import { expect, test, type Page } from "@playwright/test";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const pick = (page: Page, name: string) => page.getByRole("group", { name: "Which allergen?" }).getByRole("button", { name, exact: true }).click();

test.beforeEach(async ({ page }) => {
  await page.goto("/kitchen");
  await expect(page.getByRole("heading", { name: "Which allergen is at the table?" })).toBeVisible();
});

test("peanuts reach six dishes, and the chips route goes through the tongs", async ({ page }) => {
  await pick(page, "Peanuts");
  await expect(page.locator(".big")).toHaveText("6");
  await page.locator('.plate[data-id="chips"]').click();
  await expect(page.getByRole("listitem").filter({ hasText: "The tongs can go to chips without a full wash." })).toBeVisible();
  await expect(page.locator(".route circle")).toHaveCount(3);
});

test("three changes free every dish, and undo brings the routes back", async ({ page }) => {
  await pick(page, "Peanuts");
  await tab(page, "Fix");
  await expect(page.getByRole("heading", { name: "Get a second pair of tongs" })).toBeVisible();
  await expect(page.getByText("Frees 4 of 6:").first()).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Make this change" }).first().click();
  await expect(page.getByRole("heading", { name: "No routes left for peanuts" })).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "6 dishes to free. Start here." })).toBeVisible();
});

test("when one change is not enough, two that work together are offered", async ({ page }) => {
  await pick(page, "Gluten");
  await tab(page, "Fix");
  await page.getByRole("button", { name: "Make this change" }).first().click();
  await expect(page.getByRole("heading", { name: "4 dishes to free. This takes two changes." })).toBeVisible();
  await expect(page.getByText("Together they free 3 of 4:").first()).toBeVisible();
  await page.getByRole("button", { name: "Make both changes" }).first().click();
  await expect(page.getByRole("heading", { name: "Get a second steel tray" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "4 dishes to free. This takes two changes." })).toBeVisible();
});

test("drawing a full wash after the satay changes the answer, and survives a reload", async ({ page, isMobile }) => {
  await tab(page, "Draw");
  await page.locator('.plate[data-id="satay"]').click();
  await page.getByRole("button", { name: "Full wash", exact: true }).click();
  await page.locator('.tool[data-id="tongs"]').click();
  await expect(page.getByText("Full wash: tongs")).toBeVisible();
  await pick(page, "Peanuts");
  await expect(page.locator(".big")).toHaveText("2");
  await page.reload();
  await pick(page, "Peanuts");
  await expect(page.locator(".big")).toHaveText("2");
  if (!isMobile) {
    await page.getByRole("button", { name: "Start again" }).click();
    await expect(page.locator(".big")).toHaveText("6");
  }
});

test("a glow nobody drew leads to a missing touch, and dark keeps the route", async ({ page }) => {
  await tab(page, "Blacklight");
  await page.locator('.tool[data-id="cloth"]').click();
  await page.locator('.tool[data-id="tongs"]').click();
  await page.locator('.tool[data-id="tongs"]').click();
  await expect(page.getByText("Side towel glowed, and nothing you drew explains it.")).toBeVisible();
  await expect(page.getByText("The route stays. Powder can miss a spot, so dark proves nothing.")).toBeVisible();
  await page.getByRole("button", { name: "Yes, add it" }).first().click();
  await expect(page.getByText("Side towel glowed, and nothing you drew explains it.")).toBeHidden();
});

test("the card lists what a server may say", async ({ page }) => {
  await tab(page, "Card");
  const card = page.getByRole("article");
  await expect(card.getByRole("heading", { name: "Peanuts" })).toBeVisible();
  await expect(card).toContainText("Chips, Grilled halloumi, Crispy prawns, Falafel wrap, Charred corn, Tomato soup");
  await expect(card).toContainText("Not confirmed by anyone yet");
});

test("nothing spills sideways", async ({ page }) => {
  for (const name of ["Spread", "Fix", "Draw", "Blacklight", "Card"]) {
    await tab(page, name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
  }
});

test("arrow keys move a tool", async ({ page }) => {
  await tab(page, "Draw");
  const board = page.locator('.tool[data-id="tongs"]');
  const before = (await board.boundingBox())!.x;
  await board.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await board.boundingBox())!.x).toBeGreaterThan(before + 5);
});

test("a drawing can be saved as a file and opened again", async ({ page }) => {
  await tab(page, "Draw");
  await page.getByText("Keep a copy").click();
  const [saved] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save as a file" }).click()]);
  expect(saved.suggestedFilename()).toBe("the-sample-cafe.json");
  const dishes = await page.locator(".plate").count();
  await page.getByRole("button", { name: "Delete job" }).click();
  await expect(page.getByRole("button", { name: "Chop the peanuts" })).toHaveCount(0);
  await page.getByLabel("Open a file").setInputFiles(await saved.path());
  await expect(page.getByRole("button", { name: "Chop the peanuts" })).toHaveCount(1);
  await expect(page.locator(".plate")).toHaveCount(dishes);
  await page.getByLabel("Open a file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.getByText("That file is not a Same Tongs drawing.")).toBeVisible();
});

test("the undo key takes back a change", async ({ page }) => {
  await pick(page, "Peanuts");
  await tab(page, "Fix");
  await page.getByRole("button", { name: "Make this change" }).first().click();
  await expect(page.getByRole("heading", { name: "2 dishes to free. Start here." })).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("heading", { name: "6 dishes to free. Start here." })).toBeVisible();
});

test("arrow keys walk through the views", async ({ page }) => {
  await page.getByRole("tab", { name: "Spread" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Fix" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Fix" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "Card" })).toBeFocused();
});

test("marks do not follow you to another dish", async ({ page }) => {
  await tab(page, "Blacklight");
  await page.locator('.tool[data-id="cloth"]').click();
  await expect(page.getByText("Side towel glowed, and nothing you drew explains it.")).toBeVisible();
  await page.locator('.plate[data-id="brownie"]').click();
  await expect(page.locator('.tool[data-id="cloth"]')).toHaveAttribute("aria-label", /not looked at/);
});

test("a job that is full says so instead of dropping the touch", async ({ page }) => {
  await tab(page, "Draw");
  await page.locator('.plate[data-id="chips"]').click();
  const steps = page.getByRole("list", { name: "Steps of Chips" }).getByRole("listitem");
  const tongs = page.locator('.tool[data-id="tongs"]');
  for (let n = await steps.count(); n < 24; n++) {
    await tongs.click();
    await expect(steps).toHaveCount(n + 1);
  }
  await expect(page.locator("main [role=alert]")).toHaveCount(0);
  await tongs.click();
  await expect(page.locator("main [role=alert]")).toContainText("up to 24 steps");
  await expect(steps).toHaveCount(24);
  await page.reload();
  await tab(page, "Draw");
  await page.locator('.plate[data-id="chips"]').click();
  await expect(steps).toHaveCount(24);
});

test("focus follows the answer when the pressed button goes away", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  await page.locator("#view").getByRole("button", { name: "Peanuts" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "dishes can pick up peanuts" })).toBeFocused();
  await expect(page.getByText("Peanuts can reach 6 dishes")).toBeVisible();
  await page.locator("#view").getByRole("button", { name: "Chips" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Chips" })).toBeFocused();
  await expect(page.locator('.plate[data-id="chips"]')).toHaveAttribute("aria-pressed", "true");
});

import { expect, test, type Page } from "@playwright/test";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();

test("a food truck gets its first answer in three presses, without an account", async ({ page }) => {
  await page.goto("/kitchen");
  await page.getByRole("link", { name: "Draw yours" }).click();
  await page.getByRole("link", { name: "Start from the food truck" }).click();
  await page.getByRole("group", { name: "Which allergen?" }).getByRole("button", { name: "Peanuts" }).click();
  await expect(page.locator(".big")).toHaveText("4");
  await expect(page.getByText("This food truck is made up. Change it until it is yours.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("changes to a started kitchen stay in the browser and out of the sample cafe", async ({ page }) => {
  await page.goto("/kitchen?start=sandwich");
  await page.getByRole("button", { name: "Make it mine" }).click();
  await page.locator('.plate[data-id="soup"]').click();
  await page.getByRole("button", { name: "Delete dish" }).click();
  await expect(page.locator(".plate")).toHaveCount(6);
  await page.reload();
  await expect(page.locator(".plate")).toHaveCount(6);
  await expect(page.getByText("This sandwich bar is made up.")).toBeHidden();
  await page.goto("/kitchen");
  await expect(page.locator(".plate")).toHaveCount(9);
  await page.goto("/kitchen?start=sandwich");
  await tab(page, "Draw");
  await page.getByRole("button", { name: "Start this kitchen again" }).click();
  await expect(page.locator(".plate")).toHaveCount(7);
});

test("a phone gets the small pictures and not the big ones as well", async ({ page, isMobile }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(new URL(r.url()).pathname));
  await page.goto("/kitchen");
  await expect(page.locator('.tool[data-id="tongs"]')).toBeVisible();
  await expect.poll(() => [...new Set(asked.filter((p) => p.endsWith("/t-tongs.webp")))]).toEqual([isMobile ? "/art/s/t-tongs.webp" : "/art/t-tongs.webp"]);
  await page.waitForLoadState("networkidle");
  expect(asked.filter((p) => p.startsWith(isMobile ? "/art/t-" : "/art/s/"))).toEqual([]);
});

test("an empty bench walks from a pasted menu to the first route", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("link", { name: "Start from an empty bench" }).click();
  await page.getByLabel("Paste your menu, one per line").fill("• Pad thai  £9.50\n\nChips 3.00");
  await page.getByRole("button", { name: "Add as dishes" }).click();
  await expect(page.getByText("0 of 2 dishes drawn")).toBeVisible();
  await page.getByRole("group", { name: "In the recipe" }).getByRole("button", { name: "Peanuts" }).click();
  await page.locator('.tool[data-id="tongs"]').click();
  await page.getByRole("button", { name: "Next: Chips" }).click();
  await page.locator('.tool[data-id="tongs"]').click();
  await expect(page.getByText("2 of 2 dishes drawn")).toBeVisible();
  await page.getByRole("button", { name: "See what can spread" }).click();
  await page.getByRole("group", { name: "Which allergen?" }).getByRole("button", { name: "Peanuts" }).click();
  await expect(page.locator(".big")).toHaveText("1");
});

test("the empty room is on screen before any script runs, and nothing jumps when the tools arrive", async ({ page, browser, baseURL, viewport }) => {
  const still = await browser.newContext({ javaScriptEnabled: false, viewport });
  const plain = await still.newPage();
  await plain.goto(`${baseURL}/kitchen`);
  await expect(plain.getByRole("heading", { name: "Which allergen is at the table?" })).toBeVisible();
  await expect(plain.locator(".bench")).toBeVisible();
  await still.close();

  await page.addInitScript(() => {
    const w = window as unknown as { jumped: number };
    w.jumped = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.jumped += (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/kitchen");
  await expect(page.locator('.tool[data-id="tongs"]')).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => (window as unknown as { jumped: number }).jumped)).toBeLessThan(0.01);
});

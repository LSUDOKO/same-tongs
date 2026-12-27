import { expect, test } from "@playwright/test";

test("the front page tells the story and its bench works", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The tongs do.");
  await page.getByRole("button", { name: "Turn the lights off" }).click();
  await expect(page.locator(".landing")).toHaveAttribute("data-lights", "off");
  await expect(page.locator("#try .big")).toHaveText("6");
  await page.locator("#try").getByRole("button", { name: "Celery", exact: true }).click();
  await expect(page.locator("#try h2")).toContainText("celery");
  expect(errors).toEqual([]);
});

test("with reduced motion every section is readable without scrolling effects", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await expect(page.locator(".hero canvas")).toHaveCount(0);
  for (const leg of await page.locator(".leg h3").all()) await expect(leg).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("an unknown address gets a helpful page", async ({ page }) => {
  expect((await page.goto("/nothing-here"))?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Open the sample cafe" })).toBeVisible();
});

test("the lights button waits until a press can work", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Turn the lights off" })).toBeDisabled();
  await context.close();
});

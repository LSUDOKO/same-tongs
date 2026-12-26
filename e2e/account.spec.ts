import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

/** Creates a throwaway account, so it only ever runs against the local backend. */
test.skip(!!process.env.BASE_URL && !/localhost|127\.0\.0\.1/.test(process.env.BASE_URL), "local backend only");

test.setTimeout(150_000);

test("an edit survives a lost answer and a quick exit", async ({ page }) => {
  await page.goto("/mine");
  await page.getByLabel("Email").fill(`test-${randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByRole("button", { name: "Copy the sample" }).click();
  await page.getByRole("tab", { name: "Draw", exact: true }).click();
  await page.locator('.plate[data-id="chips"]').click();
  const steps = page.getByRole("list", { name: "Steps of Chips" }).getByRole("listitem");
  const before = await steps.count();

  // The first save lands, but its answer never comes back.
  let lost = 0;
  await page.route(/\/kitchens\?/, async (route) => {
    if (route.request().method() !== "PATCH" || lost++) return route.continue();
    await route.fetch();
    await route.abort();
  });
  await page.locator('.tool[data-id="cloth"]').click();
  await expect(page.getByText("Not saved yet. Trying again.")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible({ timeout: 20_000 });

  // Leaving at once stores the edit that was still waiting.
  await page.locator('.tool[data-id="cloth"]').click();
  await page.getByRole("link", { name: "My kitchens" }).click();
  await page.getByRole("link", { name: "Open Copy of the sample cafe" }).click();
  await page.getByRole("tab", { name: "Draw", exact: true }).click();
  await page.locator('.plate[data-id="chips"]').click();
  await expect(steps).toHaveCount(before + 2);
});

test("draw a kitchen, confirm a card, share it, and see it go out of date", async ({ page, browser }) => {
  await page.goto("/mine");
  await page.getByLabel("Email").fill(`test-${randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByRole("button", { name: "Draw a new kitchen" }).click();

  await page.getByLabel("Paste your menu, one per line").fill("Pad thai\nChips");
  await page.getByRole("button", { name: "Add as dishes" }).click();
  await page.getByRole("group", { name: "In the recipe" }).getByRole("button", { name: "Peanuts" }).click();
  await page.locator('.tool[data-id="tongs"]').click();
  await page.locator('.plate[data-id="chips"]').click();
  await page.locator('.tool[data-id="tongs"]').click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Peanuts" }).first().click();
  await expect(page.locator(".big")).toHaveText("1");

  await page.getByRole("tab", { name: "Card", exact: true }).click();
  await page.getByLabel("I checked this drawing against the kitchen today").fill("Meera");
  await page.getByRole("button", { name: "Confirm the card" }).click();
  await expect(page.getByText("Drawing confirmed by Meera")).toBeVisible();
  await page.getByRole("button", { name: "Share with the team" }).click();
  const link = await page.getByLabel("Team link").inputValue();

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy the link" }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);

  const server = await (await browser.newContext()).newPage();
  await server.goto(link);
  await server.getByRole("button", { name: "Peanuts" }).click();
  await expect(server.getByRole("article")).toContainText("Route foundChips");
  await expect(server.locator("main [role=alert]")).toHaveCount(0);

  await server.context().setOffline(true);
  await server.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(server.locator("main [role=alert]")).toContainText("We could not check for changes");
  await server.context().setOffline(false);

  await page.getByRole("tab", { name: "Fix", exact: true }).click();
  await page.getByRole("button", { name: "Make this change" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await page.waitForTimeout(1500);
  await server.reload();
  await expect(server.locator("main [role=alert]")).toContainText("Out of date");

  await page.getByRole("tab", { name: "Card", exact: true }).click();
  await page.getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByText("The old link no longer works.")).toBeVisible();
  await server.reload();
  await expect(server.getByRole("heading", { name: "This card is not shared any more" })).toBeVisible();
});

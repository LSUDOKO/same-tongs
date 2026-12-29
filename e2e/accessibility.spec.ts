import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Every rule for WCAG 2.2 A and AA that a machine can check. */
const problems = async (page: Page) => {
  // Entrances fade in, and half-faded text fails contrast for a moment.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`);
};

test.setTimeout(150_000);
test.use({ reducedMotion: "reduce" });

for (const path of ["/", "/privacy", "/start", "/mine", "/pass", "/no-such-page"])
  test(`${path} has no accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading").first()).toBeVisible();
    expect(await problems(page)).toEqual([]);
  });

test("the kitchen has none in any view, lights on or off", async ({ page }) => {
  await page.goto("/kitchen");
  for (const dark of [false, true]) {
    if (dark) {
      await page.getByRole("tab", { name: "Spread" }).click();
      await page.getByRole("group", { name: "Which allergen?" }).getByRole("button", { name: "Peanuts" }).click();
    }
    for (const name of ["Spread", "Fix", "Draw", "Blacklight", "Card"]) {
      await page.getByRole("tab", { name, exact: true }).click();
      expect.soft(await problems(page), `${name}, ${dark ? "dark" : "light"}`).toEqual([]);
    }
  }
});

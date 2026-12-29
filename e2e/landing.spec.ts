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

test("a computer that draws 3D in software gets the picture of the tongs, so presses still work", async ({ page }) => {
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.getParameter = () => "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)";
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Turn the lights off" })).toBeEnabled();
  await expect(page.locator(".hero-tongs img")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator(".hero canvas")).toHaveCount(0);
});

test("the headline never covers the lights button while its words fly in", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Turn the lights off" });
  const word = page.locator(".hero h1 .lit-line div").first();
  await expect(word).toBeAttached();
  await expect(word).toHaveCSS("opacity", "1");
  const [b, w] = [(await button.boundingBox())!, (await word.boundingBox())!];
  await page.addStyleTag({ content: `.hero h1 .lit-line div { transform: translateY(${b.y - w.y - 20}px) !important }` });
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator(".landing")).toHaveAttribute("data-lights", "off");
});

test("the words stay on the plain wall at every width, and nothing jumps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => ((window as unknown as { shift: number }).shift = ((window as unknown as { shift: number }).shift ?? 0) + (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true });
  });
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Turn the lights off" })).toBeEnabled();
    const at = await page.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
      const wall = box(".hero-room .calm");
      const [, n, unit] = getComputedStyle(document.querySelector(".hero-room .calm")!).backgroundImage.match(/\) ([\d.]+)(%|px)/)!;
      const plain = (size: number) => (unit === "%" ? (size * Number(n)) / 100 : Number(n));
      const words = [...document.querySelectorAll(".hero h1 span")].flatMap((e) => {
        const range = document.createRange();
        range.selectNodeContents(e.firstChild!);
        return [...range.getClientRects()].map((r) => r.right);
      });
      return {
        right: Math.max(...words), plainRight: plain(wall.width),
        bottom: Math.max(...[...document.querySelectorAll(".hero-copy .btn")].map((b) => b.getBoundingClientRect().bottom)), plainBottom: wall.top + plain(wall.height),
      };
    });
    if (width > 960) expect(at.right, `${width}`).toBeLessThanOrEqual(at.plainRight);
    else expect(at.bottom, `${width}`).toBeLessThanOrEqual(at.plainBottom);
    expect(await page.evaluate(() => (window as unknown as { shift?: number }).shift ?? 0), `${width}`).toBeLessThan(0.01);
  }
});

test("the first screen does not wait for pictures it does not show", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const asked: string[] = [];
  page.on("request", (r) => asked.push(new URL(r.url()).pathname));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(asked).toContain("/art/s/kitchen-day.webp");
  for (const later of ["/art/kitchen-day.webp", "/art/kitchen-night.webp", "/art/pinch-worried.webp", "/art/brownie.webp"]) expect(asked).not.toContain(later);
  await page.locator("#try").scrollIntoViewIfNeeded();
  await expect.poll(() => asked).toContain("/art/s/brownie.webp");
});

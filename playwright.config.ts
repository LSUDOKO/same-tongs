import { defineConfig, devices } from "@playwright/test";

/** Runs against a page that is already up. Locally that is `aws amplifygen3 local run`. */
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /sample/ },
  ],
});

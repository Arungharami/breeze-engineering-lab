import { defineConfig, devices } from "@playwright/test";

// Local runs use the installed Microsoft Edge (channel "msedge") unless
// PW_CHANNEL is set; CI installs Playwright's Chromium and sets PW_CHANNEL="".
const channel = process.env.PW_CHANNEL ?? (process.env.CI ? undefined : "msedge");
const port = Number(process.env.E2E_PORT ?? 3217);

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", ...(channel ? { channel } : {}) },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...(channel ? { channel } : {}) }, testIgnore: /responsive\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"], ...(channel ? { channel } : {}) }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false, // never attach to an unrelated server already on the port
    timeout: 120_000,
  },
});

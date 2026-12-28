import { defineConfig } from "@playwright/test";

// Uses the Edge that is already installed, so there is no browser to download.
// Started by scripts/test.mjs. Port 4701 keeps tests away from the app you are using on 4700.
export default defineConfig({
  testDir: "tests",
  timeout: 40_000,
  globalTimeout: 300_000,
  workers: 5,
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:4701", channel: "msedge", headless: true, actionTimeout: 6_000 },
  webServer: {
    command: "npx next start -p 4701",
    url: "http://localhost:4701",
    timeout: 30_000,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
});

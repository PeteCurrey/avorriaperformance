import { defineConfig, devices } from "@playwright/test";

// These sign in and follow one job across several people's screens, checking phone widths as they go. Once is enough.
const LONG = /(control-room|dashboards|growth|money)\.spec\.ts/;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "tablet-chrome",
      testIgnore: LONG,
      use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } },
    },
    {
      name: "mobile-chrome",
      testIgnore: LONG,
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: "AVORRIA_DEMO_MODE=1 pnpm exec next start -p 3000 -H 127.0.0.1",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});

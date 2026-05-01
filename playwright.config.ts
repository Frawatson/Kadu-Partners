import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // Fail the build on CI if you accidentally left test.only in the source code.
  forbidOnly: !!process.env.CI,
  // Retry once on CI to account for flakiness in dev-server startup.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: "http://localhost:3002",
    // Capture trace on first retry to help debug failures in CI.
    trace: "on-first-retry",
    // Screenshot only on failure to keep artifacts small.
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  // Start the Vite dev server before tests. MSW activates automatically.
  webServer: {
    command: "npm run dev",
    port: 3002,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});

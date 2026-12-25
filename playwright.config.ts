/// <reference types="node" />
import { defineConfig, devices } from "@playwright/test";

const LOCAL_URL = "http://localhost:4200";
const isCI = !!process.env["CI"];
const externalUrl = process.env["BASE_URL"];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // The hosted API is shared with other students, so keep the load low.
  workers: 4,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: externalUrl ?? LOCAL_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalUrl
    ? undefined
    : {
        command: "npm start",
        url: LOCAL_URL,
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});

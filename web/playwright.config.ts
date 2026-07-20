import { defineConfig, devices } from "@playwright/test";

const realBackend = process.env.OMNIMAM_E2E_ALLOW_MUTATION === "1";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: {
    baseURL: process.env.OMNIMAM_E2E_BASE_URL || "http://127.0.0.1:9990",
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    { name: "mobile", use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } } },
    { name: "real-desktop", grep: /@real/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    { name: "real-mobile", grep: /@real/, use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } } }
  ],
  globalSetup: realBackend ? "./e2e/global-setup.ts" : undefined
});

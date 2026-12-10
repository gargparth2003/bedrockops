import { defineConfig, devices } from "@playwright/test";

const external = process.env.PLAYWRIGHT_BASE_URL;
export default defineConfig({
  testDir: "./tests/e2e", fullyParallel: true, retries: 0, timeout: 30_000,
  use: { baseURL: external ?? "http://127.0.0.1:3100", trace: "retain-on-failure", screenshot: "only-on-failure", launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } },
  webServer: external ? undefined : { command: "npm run build:public && cp -R .next/static .next/standalone/.next/ && cp -R public .next/standalone/ && PORT=3100 HOSTNAME=127.0.0.1 node .next/standalone/server.js", url: "http://127.0.0.1:3100", reuseExistingServer: false, timeout: 180_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["iPhone 13"], browserName: "chromium" } }]
});

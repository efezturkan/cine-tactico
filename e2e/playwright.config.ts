import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 3114);
const REMOTE = process.env.E2E_BASE_URL; // canlı önizleme testi: yerel sunucu açılmaz
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: REMOTE || `http://localhost:${PORT}`, trace: "off" },
  webServer: REMOTE ? undefined : { command: `node serve.mjs ../out ${PORT}`, port: PORT, reuseExistingServer: true },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});

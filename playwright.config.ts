import { defineConfig, devices } from "@playwright/test";

/** `npm run test:e2e` builds and runs the site against a stand-in database, so tests never touch the real one. */
const fake = { NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54399", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test", BREVO_API_KEY: "test-key", BREVO_API_URL: "http://localhost:54399/brevo", NEXT_PUBLIC_SITE_URL: "http://localhost:3456" };

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3456", trace: "on-first-retry", launchOptions: { executablePath: process.env.CHROME_PATH, args: ["--enable-unsafe-swiftshader"] /* draws the gallery without a graphics card */ } },
  webServer: [
    { command: "node tests/e2e/fake-supabase.mjs", url: "http://localhost:54399/health" },
    { command: "npm run build && npm start -- -p 3456", url: "http://localhost:3456", env: fake, timeout: 240_000 },
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});

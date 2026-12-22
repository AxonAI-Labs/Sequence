import { defineConfig, devices } from "@playwright/test";
import { localSupabase } from "./tests/local-supabase";

const port = 3100;
const { url, publishableKey } = localSupabase();

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 3,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"], testIgnore: "mobile.spec.ts" },
    { name: "mobile", use: devices["Pixel 7"], testMatch: "mobile.spec.ts" },
  ],
  // Serves the production build, so run `pnpm build` first.
  webServer: {
    command: `pnpm start --port ${port}`,
    url: `http://localhost:${port}/login`,
    env: { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publishableKey },
  },
});

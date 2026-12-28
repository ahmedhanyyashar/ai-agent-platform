import { defineConfig, devices } from "@playwright/test"

// The whole set runs on chromium. The primary journeys also run on firefox,
// webkit and at the narrow width, but only in CI (the CI variable is set).
const primary =
  /(sign-in|agents|dashboard|runs|layout|privacy|creation|draft|connections|connect|schedule|chat|before-hydration|tour|guide)\.spec\.ts/

const ciProjects = [
  {
    name: "firefox",
    use: { ...devices["Desktop Firefox"] },
    testMatch: primary,
  },
  {
    name: "webkit",
    use: { ...devices["Desktop Safari"] },
    testMatch: primary,
  },
  {
    name: "narrow",
    use: {
      browserName: "chromium" as const,
      viewport: { width: 360, height: 740 },
      hasTouch: true,
    },
    testMatch: primary,
  },
]

// The journeys run against the development stack: the web application, the
// worker and the gateway on the development database (docker/compose.yaml,
// migrated). A server that is already running is reused.
//
// The specs expect no reasoning service: the web application and the worker
// start with an empty key (an environment value wins over the .env file), so
// a real key in .env does not change what the journeys see.
const noModel = {
  MODEL_API_KEY: "",
  DEMO_REPLIES: "live",
}
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // a cold development build is slow on webkit
  // the development server compiles a page or route on its first request,
  // which on a busy machine takes longer than the usual waits
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    ...(process.env.CI ? ciProjects : []),
  ],
  webServer: [
    {
      command: "next dev",
      // no proxy in front of the application, as in CI
      env: {
        ...noModel,
        TRUSTED_PROXY_HOPS:
          process.env.TRUSTED_PROXY_HOPS ?? "0",
      },
      url: "http://localhost:3000/sign-in",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command:
        "tsx --env-file-if-exists=.env src/worker/main.ts",
      env: noModel,
      url: "http://localhost:4001/health",
      reuseExistingServer: true,
    },
    {
      command:
        "tsx --env-file-if-exists=.env src/gateway/main.ts",
      url: "http://localhost:4002/health",
      reuseExistingServer: true,
    },
  ],
})

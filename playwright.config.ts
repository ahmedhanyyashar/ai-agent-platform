import { defineConfig } from "@playwright/test"

// The journeys run against the development stack: the web application, the
// worker and the gateway on the development database (docker/compose.yaml,
// migrated). A server that is already running is reused.
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
  ],
  webServer: [
    {
      command: "next dev",
      url: "http://localhost:3000/sign-in",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command:
        "tsx --env-file-if-exists=.env src/worker/main.ts",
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

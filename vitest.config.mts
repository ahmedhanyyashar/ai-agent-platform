import { readFileSync } from "node:fs"
import path from "node:path"
import { parseEnv } from "node:util"

import { defineConfig } from "vitest/config"

const alias = {
  "@": path.resolve(import.meta.dirname, "src"),
}

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude: [
            "**/node_modules/**",
            "**/*.integration.test.ts",
            "tests/e2e/**",
          ],
        },
      },
      {
        resolve: { alias },
        test: {
          name: "component",
          environment: "jsdom",
          include: ["**/*.test.tsx"],
          exclude: ["**/node_modules/**", "tests/e2e/**"],
          setupFiles: ["./src/test/vitest.setup.ts"],
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          environment: "node",
          env: parseEnv(
            readFileSync(
              path.resolve(
                import.meta.dirname,
                ".env.test"
              ),
              "utf8"
            )
          ),
          // the tests share one database
          fileParallelism: false,
          include: ["**/*.integration.test.ts"],
          exclude: ["**/node_modules/**"],
        },
      },
    ],
  },
})

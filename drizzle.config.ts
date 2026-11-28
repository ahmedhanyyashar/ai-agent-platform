import { defineConfig } from "drizzle-kit"

// Generation reads the tables only; migrations are applied by
// scripts/migrate.ts, which validates the connection through src/lib/config.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/data-access/tables/*.ts",
  out: "./drizzle/migrations",
})

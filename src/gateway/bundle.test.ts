import { build } from "esbuild"
import { describe, expect, it } from "vitest"

async function bundleInputs(entry: string) {
  const { metafile } = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    metafile: true,
    platform: "node",
    format: "esm",
    external: ["pg-native"],
    logLevel: "silent",
  })
  return Object.keys(metafile.inputs)
}

// The test runs a real esbuild bundle of the whole gateway graph, node_modules
// included (about 0.5 s alone, 1.3 s beside the other test files). The default
// 5 s limit leaves too little room when other test or build processes compete
// for the CPU, so this one test gets a limit sized to that work.
const BUNDLE_TIMEOUT_MS = 30_000

describe("gateway bundle", () => {
  it(
    "imports nothing from the web code, the worker, or their frameworks, only the adapter contract and adapters from the modules",
    async () => {
      const inputs = await bundleInputs(
        "src/gateway/main.ts"
      )
      const forbidden =
        /^src\/(app|components|hooks|server|worker)\/|^src\/modules\/(?!adapters\/(contract\.ts|adapters\/|sample\/))|node_modules\/(\.pnpm\/)?(next|react|react-dom)[@/]/
      expect(
        inputs.filter((file) => forbidden.test(file))
      ).toEqual([])
      expect(inputs).toContain("src/gateway/server.ts")
    },
    BUNDLE_TIMEOUT_MS
  )
})

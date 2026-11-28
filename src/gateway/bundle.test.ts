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

describe("gateway bundle", () => {
  it("AD-17: imports nothing from the web code, the worker, or their frameworks, only the adapter contract and adapters from the modules", async () => {
    const inputs = await bundleInputs("src/gateway/main.ts")
    const forbidden =
      /^src\/(app|components|hooks|server|worker)\/|^src\/modules\/(?!adapters\/(contract\.ts|adapters\/|sample\/))|node_modules\/(\.pnpm\/)?(next|react|react-dom)[@/]/
    expect(
      inputs.filter((file) => forbidden.test(file))
    ).toEqual([])
    expect(inputs).toContain("src/gateway/server.ts")
  })
})

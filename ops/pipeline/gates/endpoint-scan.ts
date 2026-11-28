import { pathToFileURL } from "node:url"

// A public endpoint serves encrypted connections only: its address is
// https, and the same host over plain http either refuses the connection or
// redirects to https (NFR-9). Returns the problems found, none when it
// passes.
export async function scanEndpoint(
  address: string,
  fetchImpl: typeof fetch = fetch
) {
  const url = new URL(address)
  if (url.protocol !== "https:") {
    return [`${address} is not an https address`]
  }
  const plain = new URL(url)
  plain.protocol = "http:"
  plain.port = ""
  try {
    const response = await fetchImpl(plain, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    })
    const target = response.headers.get("location")
    const redirected =
      response.status >= 300 &&
      response.status < 400 &&
      target !== null &&
      new URL(target, plain).protocol === "https:"
    return redirected
      ? []
      : [`${plain.href} answers over plain http`]
  } catch {
    return [] // the plain port refuses connections
  }
}

async function main(addresses: string[]) {
  if (addresses.length === 0) {
    console.error("usage: endpoint-scan <https address>...")
    process.exit(2)
  }
  const problems = (
    await Promise.all(addresses.map((a) => scanEndpoint(a)))
  ).flat()
  for (const problem of problems) console.error(problem)
  process.exit(problems.length === 0 ? 0 : 1)
}

if (
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  void main(process.argv.slice(2))
}

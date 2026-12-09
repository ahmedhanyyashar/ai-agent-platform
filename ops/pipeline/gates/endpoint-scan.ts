import { pathToFileURL } from "node:url"

// A public endpoint serves encrypted connections only: its address is
// https, and the same host over plain http either refuses the connection or
// redirects to https. Returns the problems found, none when it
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

// The gateway is reachable from inside the private network only. The scan
// runs outside it, so the gateway's health route must not answer: a refused
// connection, a timeout or a not-found or forbidden reply from the platform's
// front end passes; any success reply fails.
export async function scanPrivateEndpoint(
  address: string,
  fetchImpl: typeof fetch = fetch
) {
  const probe = new URL("/health", address)
  try {
    const response = await fetchImpl(probe, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    })
    return response.ok
      ? [
          `${probe.href} answers from outside the private network`,
        ]
      : []
  } catch (error) {
    return isRefusedOrTimedOut(error)
      ? []
      : [
          `${probe.href} could not be checked: ${describe(error)}`,
        ]
  }
}

// The cause undici reports under "fetch failed", or the abort of the timeout.
function errorCode(error: unknown): string {
  const cause = (error as { cause?: { code?: string } })
    ?.cause
  return (
    cause?.code ?? (error as { code?: string })?.code ?? ""
  )
}

function isRefusedOrTimedOut(error: unknown) {
  if (
    error instanceof DOMException &&
    error.name === "TimeoutError"
  ) {
    return true
  }
  return [
    "ECONNREFUSED",
    "ETIMEDOUT",
    "UND_ERR_CONNECT_TIMEOUT",
  ].includes(errorCode(error))
}

function describe(error: unknown) {
  return (
    errorCode(error) || (error as Error)?.message || "error"
  )
}

async function main(args: string[]) {
  const split = args.indexOf("--private")
  const addresses = split < 0 ? args : args.slice(0, split)
  const privateAddresses =
    split < 0 ? [] : args.slice(split + 1)
  if (addresses.length + privateAddresses.length === 0) {
    console.error(
      "usage: endpoint-scan <https address>... [--private <gateway address>...]"
    )
    process.exit(2)
  }
  const problems = (
    await Promise.all([
      ...addresses.map((a) => scanEndpoint(a)),
      ...privateAddresses.map((a) =>
        scanPrivateEndpoint(a)
      ),
    ])
  ).flat()
  for (const problem of problems) console.error(problem)
  process.exit(problems.length === 0 ? 0 : 1)
}

if (
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  void main(process.argv.slice(2))
}

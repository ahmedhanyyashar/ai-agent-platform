import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export type Finding = {
  path: string
  line: number
  rule: string
}

const rules: { name: string; pattern: RegExp }[] = [
  {
    name: "private key",
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  {
    name: "cloud access key",
    pattern: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: "service token",
    pattern:
      /\b(?:sk-[\w-]{20,}|(?:ghp|gho|ghs)_\w{20,}|xox[abprs]-[\w-]{10,})/,
  },
  {
    name: "bearer token",
    pattern: /\bBearer\s+[\w.~+/=-]{20,}/,
  },
  {
    name: "password in an address",
    pattern: /:\/\/[^/\s:@"']+:[^@\s/"']{4,}@/,
  },
  {
    name: "secret assigned in source",
    pattern:
      /\b\w*(?:secret|password|passwd|token|api[-_]?key)\w*(?<!_id)["']?\s*[:=]\s*["'][^"'\s${}]{12,}["']/i,
  },
]

// Local throwaway credentials and seeded canaries are meant to be in the
// repository: the local stack, the test environment and the tests.
const allowed = [
  /^\.env\.(example|test)$/,
  /^docker\//,
  /^ops\/environments\/development\.json$/,
  /^tests\//,
  /\.test\.tsx?$/,
  /^pnpm-lock\.yaml$/,
  /^drizzle\/migrations\/meta\//,
  /^ops\/pipeline\/gates\//,
]

export function findSecrets(path: string, text: string) {
  if (allowed.some((pattern) => pattern.test(path)))
    return []
  const found: Finding[] = []
  text.split("\n").forEach((line, index) => {
    for (const { name, pattern } of rules) {
      if (pattern.test(line)) {
        found.push({ path, line: index + 1, rule: name })
      }
    }
  })
  return found
}

// Every file Git knows about or would add: tracked and untracked, not
// ignored, and still on disk.
export function repositoryFiles() {
  return execFileSync(
    "git",
    [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
    ],
    { encoding: "utf8" }
  )
    .split("\n")
    .filter((path) => path && existsSync(path))
}

function main() {
  const findings = repositoryFiles().flatMap((path) => {
    try {
      return findSecrets(path, readFileSync(path, "utf8"))
    } catch {
      return []
    }
  })
  for (const f of findings) {
    console.error(`${f.path}:${f.line} ${f.rule}`)
  }
  process.exit(findings.length === 0 ? 0 : 1)
}

if (
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}

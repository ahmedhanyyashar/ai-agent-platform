import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export type Finding = {
  path: string
  line: number
  image: string
}

const digest = /@sha256:[0-9a-f]{64}$/

// Fails on every FROM whose image has no @sha256 digest. A FROM that names an
// earlier stage of the same file (and `scratch`) has no registry image to pin.
export function findUnpinnedImages(
  path: string,
  text: string
) {
  const stages = new Set<string>()
  const found: Finding[] = []
  text.split("\n").forEach((line, index) => {
    const match =
      /^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(
        line
      )
    if (!match) return
    const image = match[1]
    const local =
      stages.has(image.toLowerCase()) ||
      image.toLowerCase() === "scratch"
    if (!local && !digest.test(image)) {
      found.push({ path, line: index + 1, image })
    }
    if (match[2]) stages.add(match[2].toLowerCase())
  })
  return found
}

function main() {
  const paths = process.argv.slice(2)
  const findings = (
    paths.length ? paths : ["Dockerfile"]
  ).flatMap((path) =>
    findUnpinnedImages(path, readFileSync(path, "utf8"))
  )
  for (const f of findings) {
    console.error(
      `${f.path}:${f.line} ${f.image} has no @sha256 digest`
    )
  }
  process.exit(findings.length === 0 ? 0 : 1)
}

if (
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}

export type Excerpt = { code: string; line: number }

// The lines of a source file from the one holding `from` to the next one
// holding `to`, then on until the brackets opened among them are closed. The anchors are text the code already has, so the source
// carries no markers. `from` must name one line only: a moved, renamed or
// duplicated anchor is an error, never a different excerpt.
// how many brackets the lines leave open; a count, not a parser
const depth = (lines: string[]) =>
  lines.join("").split(/[([{]/).length -
  lines.join("").split(/[)\]}]/).length

export function excerpt(
  file: string,
  source: string,
  from: string,
  to: string
): Excerpt {
  const lines = source.split(/\r?\n/)
  const starts = lines.flatMap((l, i) =>
    l.includes(from) ? [i] : []
  )
  const fail = (why: string) =>
    new Error(`code tour: ${file}: ${why}`)
  const [start] = starts
  if (start === undefined || starts.length > 1) {
    throw fail(
      `"${from}" is on ${starts.length} lines, not one`
    )
  }
  const end = lines.findIndex(
    (l, i) => i >= start && l.includes(to)
  )
  if (end < 0)
    throw fail(`"${to}" does not follow "${from}"`)
  let last = end
  while (
    last + 1 < lines.length &&
    depth(lines.slice(start, last + 1)) > 0
  ) {
    last++
  }
  const block = lines.slice(start, last + 1)
  const indent = Math.min(
    ...block
      .filter((l) => l.trim())
      .map((l) => l.length - l.trimStart().length)
  )
  return {
    code: block.map((l) => l.slice(indent)).join("\n"),
    line: start + 1,
  }
}

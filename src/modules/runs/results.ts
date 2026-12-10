import {
  outputReference,
  sectionValue,
  type OutputSection,
  type RunResult,
  type SectionType,
} from "@/lib/contracts"

const line =
  /^\s*([^:\n]+?)\s*:\s*(text|list|table|links)\s*$/i

// The output format is written as one section per line, "Name: type" with
// the type text, list, table or links. A format that names no typed
// section is a single text section.
export function parseOutputFormat(format: string): {
  sections: OutputSection[]
  structured: boolean
} {
  const sections = format
    .split("\n")
    .map((l) => line.exec(l))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({
      name: m[1],
      type: m[2].toLowerCase() as SectionType,
    }))
  return sections.length
    ? { sections, structured: true }
    : {
        sections: [{ name: "Result", type: "text" }],
        structured: false,
      }
}

// The result of a run is valid only when it holds every
// section of the output format with the declared type. The output is JSON
// keyed by section name, with optional `references` for items the run
// produced in apps.
export function validateResult(
  format: string,
  output: string
): RunResult | null {
  const { sections, structured } = parseOutputFormat(format)
  let body: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(output)
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error("not an object")
    }
    body = parsed as Record<string, unknown>
  } catch {
    // an unstructured format accepts plain text as its one section
    if (structured || !output.trim()) return null
    body = { [sections[0].name]: output.trim() }
  }
  const out: RunResult = { sections: [], references: [] }
  for (const { name, type } of sections) {
    const value = sectionValue[type].safeParse(body[name])
    if (!value.success) return null
    out.sections.push({
      name,
      type,
      value: value.data,
    } as RunResult["sections"][number])
  }
  const refs = Array.isArray(body.references)
    ? body.references
    : []
  for (const ref of refs) {
    const parsed = outputReference.safeParse(ref)
    if (!parsed.success) return null
    out.references.push(parsed.data)
  }
  return out
}

// What a failed run produced before it stopped: the results of its succeeded
// steps, one list item each, cut to a readable length. Null when none worked.
export function partialResult(
  performed: string[]
): RunResult | null {
  if (performed.length === 0) return null
  const cut = (text: string) =>
    text.length > 300 ? `${text.slice(0, 300)}…` : text
  return {
    sections: [
      {
        name: "Completed steps",
        type: "list",
        value: performed.map(cut),
      },
    ],
    references: [],
  }
}

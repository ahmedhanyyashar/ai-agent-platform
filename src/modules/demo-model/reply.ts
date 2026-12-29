import { templates } from "@/modules/creation"
import { parseOutputFormat } from "@/modules/runs"

// The replies of the scripted model that serves demo accounts. Each is made
// from what the call carries: the actions on offer, what they returned and
// the output format asked for.

export const demoNote =
  "Scripted demo reply from the sample apps, not a live model."

export type DemoCall = {
  system: string
  // the text of the user messages, in order
  asked: string[]
  // the actions on offer, as `app.action`
  actions: string[]
}

export type DemoReply =
  | { text: string }
  | { actions: { name: string; arguments: object }[] }

const resultLine = /^([a-z_]+\.[a-z_]+) result: ([\s\S]*)$/
const refusedLine = /^([a-z_]+\.[a-z_]+) was refused: /

export function demoReply(call: DemoCall): DemoReply {
  const { system } = call
  if (system.startsWith("Decide whether the prompt is")) {
    return { text: JSON.stringify({ ready: true }) }
  }
  if (system.startsWith("Write an agent draft as JSON")) {
    return { text: JSON.stringify(draft(call.asked[0])) }
  }
  const results = call.asked.flatMap((text) => {
    const found = resultLine.exec(text)
    return found
      ? [{ action: found[1], value: parsed(found[2]) }]
      : []
  })
  const next = nextReads(call, results)
  if (next.length > 0) return { actions: next }

  const items = results
    // a list of titles only says what there is to read
    .filter((r) => !r.action.endsWith(".list_documents"))
    .flatMap((r) => [r.value].flat())
    .filter((value) => value !== null)
    .map(describe)
  if (system.includes("Write your final answer as JSON")) {
    return { text: structured(system, items) }
  }
  return {
    text: [
      demoNote,
      ...(items.length ? items : recorded(system)),
    ].join("\n"),
  }
}

// The read actions not asked for yet. A document is read by the id its list
// gave; without a list on offer, the first sample document is read.
function nextReads(
  call: DemoCall,
  results: { action: string; value: unknown }[]
) {
  const asked = new Set([
    ...results.map((r) => r.action),
    ...call.asked.flatMap(
      (text) => refusedLine.exec(text)?.[1] ?? []
    ),
  ])
  const pending = call.actions.filter(
    (a) => /\.(read|list)_/.test(a) && !asked.has(a)
  )
  const list = "documents.list_documents"
  const read = "documents.read_document"
  if (pending.includes(list)) {
    return [{ name: list, arguments: {} }]
  }
  return pending.flatMap((name) => {
    if (name !== read) return [{ name, arguments: {} }]
    const listed = results.find((r) => r.action === list)
    const ids = listed
      ? [listed.value]
          .flat()
          .map((d) => (d as { id: string }).id)
      : ["d1"]
    return ids.map((id) => ({ name, arguments: { id } }))
  })
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// One line for a message or a document of a sample app
function describe(value: unknown) {
  if (typeof value !== "object" || value === null) {
    return String(value)
  }
  const item = value as Record<string, unknown>
  const line = [
    item.from ?? item.author,
    item.subject ?? item.title,
    item.body ?? item.text,
  ]
    .filter(Boolean)
    .join(": ")
  return line || JSON.stringify(value)
}

// The answer in the agent's output format, one value per section, with the
// note that it is scripted in the first of them
function structured(system: string, items: string[]) {
  const format = system.slice(
    system.indexOf("Write your final answer as JSON")
  )
  const { sections } = parseOutputFormat(format)
  const lines = items.length ? items : ["Nothing to read."]
  const noted =
    sections.find((s) => s.type === "text") ?? sections[0]
  return JSON.stringify(
    Object.fromEntries(
      sections.map((section) => {
        const note = section === noted ? [demoNote] : []
        switch (section.type) {
          case "text":
            return [
              section.name,
              [
                ...note,
                `Read ${items.length} items.`,
                ...lines.slice(0, 3),
              ].join(" "),
            ]
          case "list":
            return [section.name, [...note, ...lines]]
          case "table":
            return [
              section.name,
              {
                columns: ["Item"],
                rows: [...note, ...lines].map((line) => [
                  line,
                ]),
              },
            ]
          case "links":
            return [
              section.name,
              [
                {
                  title: note[0] ?? "Sample app data",
                  url: "https://sample.invalid/",
                },
              ],
            ]
        }
      })
    )
  )
}

// What a chat call's system prompt records about the latest run
function recorded(system: string) {
  const lines = system
    .split("\n")
    .filter((l) =>
      /^(Latest run:|It failed|Actions taken:|The agent has not)/.test(
        l
      )
    )
  return lines.length
    ? lines
    : ["There is nothing recorded yet."]
}

// The ready-made draft nearest to the description
function draft(description = "") {
  const text = description.toLowerCase()
  const byId = (id: string) =>
    templates.find((t) => t.id === id)!
  const template =
    templates.find((t) => t.prompt === description) ??
    byId(
      /week|report/.test(text)
        ? "weekly-report"
        : /meeting|document|notes/.test(text)
          ? "meeting-notes"
          : /chat|channel|team/.test(text)
            ? "channel-digest"
            : "inbox-digest"
    )
  return {
    ...template.reference,
    assumptions: [
      "Demo account: this draft is a ready-made template, not written by a live model.",
    ],
    unsupportedApps: [],
  }
}

import { eq } from "drizzle-orm"

import {
  agents,
  notifications,
  results,
  runEvents,
  runs,
  type Database,
} from "@/lib/data-access"
import { saveAgent } from "@/modules/agents"

const agentsToSeed = [
  {
    key: "inbox",
    name: "Morning inbox digest",
    description:
      "What came in overnight and what needs a reply",
    objective:
      "Summarise new mail each morning and list what needs a reply",
    instructions:
      "Read the inbox and list the messages that need a reply, newest first.",
    outputFormat: "Summary: text\nNeeds a reply: list",
    skills: [{ app: "mail", actions: ["read_mail"] }],
    schedule: { kind: "daily", time: "07:30" },
  },
  {
    key: "report",
    name: "Weekly team report",
    description: "Friday summary of the team documents",
    objective: "Summarise the team documents each Friday",
    instructions:
      "List the documents changed this week and summarise each in one line.",
    outputFormat: "Summary: text\nDocuments: table",
    skills: [
      {
        app: "documents",
        actions: ["list_documents", "read_document"],
      },
    ],
    schedule: { kind: "weekly", days: [4], time: "16:00" },
  },
  {
    key: "channel",
    name: "Channel catch-up",
    description: "What the team said while you were away",
    objective: "Catch me up on the team channel",
    instructions:
      "Read the channel and summarise decisions and open questions.",
    outputFormat: "Summary: text",
    skills: [{ app: "chat", actions: ["read_messages"] }],
    schedule: { kind: "manual" },
  },
] as const

type Section = {
  name: string
  type: "text" | "list" | "table"
  value: unknown
}

type SeedRun = {
  agent: (typeof agentsToSeed)[number]["key"]
  status: "completed" | "failed" | "running"
  hoursAgo: number
  scheduled?: boolean
  steps: string[]
  result?: Section[]
  failure?: { reason: string; explanation: string }
}

const sampleRuns: SeedRun[] = [
  {
    agent: "inbox",
    status: "completed",
    hoursAgo: 3,
    scheduled: true,
    steps: ["mail.read_mail"],
    result: [
      {
        name: "Summary",
        type: "text",
        value:
          "Three messages came in overnight. Two need a reply: Ana asks to move the planning meeting to Thursday, and Sam wants the release notes reviewed before Friday. The invoice from billing needs no action.",
      },
      {
        name: "Needs a reply",
        type: "list",
        value: [
          "Ana: Quarterly planning, move to Thursday?",
          "Sam: Release notes review, before Friday",
        ],
      },
    ],
  },
  {
    agent: "inbox",
    status: "completed",
    hoursAgo: 27,
    scheduled: true,
    steps: ["mail.read_mail"],
    result: [
      {
        name: "Summary",
        type: "text",
        value:
          "One new message: an invoice from billing, due on December 9. Nothing needs a reply.",
      },
      {
        name: "Needs a reply",
        type: "list",
        value: ["Nothing today"],
      },
    ],
  },
  {
    agent: "report",
    status: "completed",
    hoursAgo: 52,
    scheduled: true,
    steps: [
      "documents.list_documents",
      "documents.read_document",
    ],
    result: [
      {
        name: "Summary",
        type: "text",
        value:
          "Four documents changed this week. The roadmap gained a December milestone and the onboarding guide was rewritten.",
      },
      {
        name: "Documents",
        type: "table",
        value: {
          columns: ["Document", "Changed", "Note"],
          rows: [
            ["Roadmap", "Tue", "December milestone added"],
            [
              "Onboarding guide",
              "Wed",
              "Rewritten for new hires",
            ],
            ["Meeting notes", "Thu", "Planning session"],
            [
              "Release checklist",
              "Thu",
              "Two steps reordered",
            ],
          ],
        },
      },
    ],
  },
  {
    agent: "channel",
    status: "failed",
    hoursAgo: 6,
    steps: ["chat.read_messages"],
    failure: {
      reason: "connection_invalid",
      explanation:
        "Access to an app stopped working during this run.",
    },
  },
  {
    agent: "report",
    status: "running",
    hoursAgo: 0.01,
    steps: ["chat.read_messages", "chat.read_messages"],
  },
]

const hours = 3_600_000

// FR-88: the sample workspace of a new demo account: three agents with their
// run history (completed, failed and running), their results and the
// notification of the failed run. Times are relative to `now`.
export async function seedDemoWorkspace(
  db: Database,
  accountId: string,
  now = new Date()
) {
  const ids = new Map<string, string>()
  for (const { key, ...input } of agentsToSeed) {
    const saved = await saveAgent(db, accountId, input)
    if (!saved.ok) {
      throw new Error(`demo seed: ${key}: ${saved.reason}`)
    }
    ids.set(key, saved.id)
  }
  await db.transaction(async (tx) => {
    for (const [n, r] of sampleRuns.entries()) {
      const agentId = ids.get(r.agent)!
      const at = new Date(
        now.getTime() - r.hoursAgo * hours
      )
      // events are appended while the run is open; it ends afterwards
      const [run] = await tx
        .insert(runs)
        .values({
          accountId,
          agentId,
          status: "running",
          agentVersion: 1,
          queuedAt: at,
          startedAt: at,
          dueAt: r.scheduled ? at : null,
          // marks sample history, which the daily run cap does not count
          requestKey: `sample-history:${n}`,
        })
        .returning({ id: runs.id })
      for (const [i, step] of r.steps.entries()) {
        await tx.insert(runEvents).values({
          accountId,
          runId: run.id,
          sequence: i + 1,
          step,
          outcome: "succeeded",
          at: new Date(at.getTime() + i * 3000),
        })
      }
      if (r.status === "running") continue
      const ended = new Date(at.getTime() + 40_000)
      await tx
        .update(runs)
        .set({
          status: r.status,
          endedAt: ended,
          failureReason: r.failure?.reason ?? null,
          failureExplanation:
            r.failure?.explanation ?? null,
        })
        .where(eq(runs.id, run.id))
      if (r.result) {
        await tx.insert(results).values({
          runId: run.id,
          accountId,
          sections: r.result,
          references: [],
          createdAt: ended,
        })
      }
      if (r.failure) {
        const name = agentsToSeed.find(
          (a) => a.key === r.agent
        )!.name
        await tx.insert(notifications).values({
          accountId,
          kind: "run_failed",
          runId: run.id,
          agentId,
          app: "chat",
          message: `A run of ${name} failed. ${r.failure.explanation}`,
          createdAt: ended,
        })
      }
    }
    // the agents are a few days old, like the history
    await tx
      .update(agents)
      .set({
        createdAt: new Date(now.getTime() - 9 * 24 * hours),
      })
      .where(eq(agents.accountId, accountId))
  })
}

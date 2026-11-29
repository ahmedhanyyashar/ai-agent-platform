import type { LanguageModel } from "ai"

import { parameters } from "@/lib/config"
import { agentInput } from "@/lib/contracts"
import {
  countAgents,
  createCreationSession,
  deleteCreationSession,
  getAccountTimezone,
  getCreationSession,
  getQuotas,
  saveAgentVersion,
  updateCreationSession,
  withAccount,
  type Database,
  type SessionRow,
} from "@/lib/data-access"
import { validateSchedule } from "@/lib/schedule"
import { agentsQuotaMessage } from "@/modules/account"
import type { CatalogEntry } from "@/modules/connections"
import { generate } from "@/modules/model-gateway"

import { clarifyPrompt, clarifyReply } from "./clarify"
import {
  draftPrompt,
  modelDraft,
  validateDraft,
} from "./draft"
import { agentsQuotaReached } from "./limits"

export type CreationDeps = {
  db: Database
  model: LanguageModel
  catalog: CatalogEntry[]
}

// NFR-2: the first question or draft arrives within 20 s; each model call
// gets a share of it.
const callTimeoutMs = 8_000

export type SessionView = {
  id: string
  status: SessionRow["status"]
  prompt: string
  // the open question, with its number out of the limit (P-3)
  question?: {
    text: string
    options: string[]
    number: number
    of: number
  }
  draft?: ReturnType<typeof validateDraft>
}

function view(row: SessionRow): SessionView {
  const open = row.steps.findIndex((s) => s.answer === null)
  return {
    id: row.id,
    status: row.status,
    prompt: row.prompt,
    ...(row.status === "clarifying" && open >= 0
      ? {
          question: {
            text: row.steps[open].question,
            options: row.steps[open].options,
            number: open + 1,
            of: parameters.clarificationQuestionLimit,
          },
        }
      : {}),
    ...(row.draft
      ? { draft: row.draft as SessionView["draft"] }
      : {}),
  }
}

function read(db: Database, accountId: string, id: string) {
  return withAccount(db, accountId, (scope) =>
    getCreationSession(
      scope,
      id,
      parameters.unsavedSessionRetentionDays
    )
  )
}

function patch(
  db: Database,
  accountId: string,
  id: string,
  change: Parameters<typeof updateCreationSession>[2]
) {
  return withAccount(db, accountId, (scope) =>
    updateCreationSession(scope, id, change)
  )
}

// Asks the next question, or generates the draft once the prompt is clear
// or the limit (P-3) is reached (FR-10, FR-11). A failure keeps the prompt
// and answers and leaves the session failed, ready to retry (FR-15).
async function advance(
  deps: CreationDeps,
  accountId: string,
  row: SessionRow
): Promise<SessionView> {
  const { db } = deps
  await patch(db, accountId, row.id, {
    status: "generating",
  })
  const transcript = [
    { role: "user" as const, content: row.prompt },
    ...row.steps.flatMap((s) => [
      { role: "assistant" as const, content: s.question },
      { role: "user" as const, content: s.answer ?? "" },
    ]),
  ]
  const fail = async () =>
    view(
      (await patch(db, accountId, row.id, {
        status: "failed",
      })) ?? row
    )

  if (
    row.steps.length < parameters.clarificationQuestionLimit
  ) {
    const asked = await generate(deps, {
      purpose: "clarify",
      accountId,
      messages: [
        { role: "system", content: clarifyPrompt },
        ...transcript,
      ],
      timeoutMs: callTimeoutMs,
      expect: clarifyReply,
    })
    if (!asked.ok) return fail()
    const reply = asked.parsed as ReturnType<
      typeof clarifyReply.parse
    >
    if ("question" in reply) {
      const updated = await patch(db, accountId, row.id, {
        status: "clarifying",
        steps: [
          ...row.steps,
          {
            question: reply.question,
            options: reply.options,
            answer: null,
          },
        ],
      })
      return view(updated ?? row)
    }
  }

  const drafted = await generate(deps, {
    purpose: "draft",
    accountId,
    messages: [
      {
        role: "system",
        content: draftPrompt(deps.catalog),
      },
      ...transcript,
    ],
    timeoutMs: callTimeoutMs,
    expect: modelDraft,
  })
  if (!drafted.ok) return fail()
  const draft = validateDraft(
    drafted.parsed as ReturnType<typeof modelDraft.parse>,
    deps.catalog
  )
  const updated = await patch(db, accountId, row.id, {
    status: "draft_ready",
    draft,
  })
  return view(updated ?? row)
}

export type StartResult =
  | { ok: true; session: SessionView }
  | { ok: false; reason: "quota"; message: string }

// FR-9, FR-16: starts a session unless the agents quota is reached.
export async function startSession(
  deps: CreationDeps,
  accountId: string,
  prompt: string
): Promise<StartResult> {
  const quota = await agentsQuotaReached(deps.db, accountId)
  if (quota !== null) {
    return {
      ok: false,
      reason: "quota",
      message: agentsQuotaMessage(quota),
    }
  }
  const row = await withAccount(
    deps.db,
    accountId,
    (scope) => createCreationSession(scope, prompt)
  )
  return {
    ok: true,
    session: await advance(deps, accountId, row),
  }
}

export async function getSession(
  db: Database,
  accountId: string,
  id: string
) {
  const row = await read(db, accountId, id)
  return row ? view(row) : null
}

// Records the answer to the open question and moves on.
export async function answer(
  deps: CreationDeps,
  accountId: string,
  id: string,
  text: string
) {
  const row = await read(deps.db, accountId, id)
  const open = row?.steps.findIndex(
    (s) => s.answer === null
  )
  if (
    !row ||
    row.status !== "clarifying" ||
    open === undefined ||
    open < 0
  ) {
    return null
  }
  const steps = row.steps.map((s, i) =>
    i === open ? { ...s, answer: text } : s
  )
  const updated = await patch(deps.db, accountId, id, {
    steps,
  })
  return advance(deps, accountId, updated ?? row)
}

// FR-15: tries again from the kept prompt and answers.
export async function retry(
  deps: CreationDeps,
  accountId: string,
  id: string
) {
  const row = await read(deps.db, accountId, id)
  if (!row || row.status !== "failed") return null
  return advance(deps, accountId, row)
}

// FR-17: a discarded session is deleted.
export async function discard(
  db: Database,
  accountId: string,
  id: string
) {
  await withAccount(db, accountId, (scope) =>
    deleteCreationSession(scope, id)
  )
}

export type SaveDraftResult =
  | { ok: true; agentId: string }
  | { ok: false; reason: "invalid"; fields: string[] }
  | { ok: false; reason: "quota"; message: string }
  | { ok: false; reason: "not_found" }

// BR-5, BR-17: saving creates the agent and closes the session together.
// The edited configuration is validated again; only now does anything
// exist outside the session (FR-18).
export async function saveDraft(
  db: Database,
  accountId: string,
  id: string,
  input: unknown
): Promise<SaveDraftResult> {
  const parsed = agentInput.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      reason: "invalid",
      fields: [
        ...new Set(
          parsed.error.issues.map((i) => String(i.path[0]))
        ),
      ],
    }
  }
  const { image, ...rest } = parsed.data
  return withAccount(db, accountId, async (scope) => {
    const session = await getCreationSession(
      scope,
      id,
      parameters.unsavedSessionRetentionDays
    )
    if (!session || session.status !== "draft_ready") {
      return { ok: false, reason: "not_found" } as const
    }
    const { agentsQuota } = await getQuotas(scope)
    if ((await countAgents(scope)) >= agentsQuota) {
      return {
        ok: false,
        reason: "quota",
        message: agentsQuotaMessage(agentsQuota),
      } as const
    }
    if (
      !validateSchedule(
        rest.schedule,
        await getAccountTimezone(scope)
      ).ok
    ) {
      return {
        ok: false,
        reason: "invalid",
        fields: ["schedule"],
      } as const
    }
    const saved = await saveAgentVersion(scope, null, {
      ...rest,
      image: image ?? null,
    })
    await updateCreationSession(scope, id, {
      status: "saved",
    })
    return { ok: true, agentId: saved!.id } as const
  })
}

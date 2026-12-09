import { and, asc, desc, eq } from "drizzle-orm"

import type { Schedule } from "@/lib/contracts"
import { dueTimes } from "@/lib/schedule"

import type { AccountScope } from "../context"
import { accounts, agents, agentVersions } from "../tables"

export type AgentConfiguration = {
  name: string
  image: string | null
  description: string
  objective: string
  instructions: string
  outputFormat: string
  skills: { app: string; actions: string[] }[]
  schedule: Schedule
}

// Writes the next configuration version and points the agent at it. The
// agent row is locked first, so two saves cannot take the same number.
// Null when the agent is not the account's.
export async function saveAgentVersion(
  scope: AccountScope,
  agentId: string | null,
  config: AgentConfiguration
) {
  let id = agentId
  if (id === null) {
    const [created] = await scope.tx
      .insert(agents)
      .values({
        accountId: scope.accountId,
        name: config.name,
      })
      .returning({ id: agents.id })
    id = created.id
  }
  const [agent] = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.id, id),
        eq(agents.accountId, scope.accountId)
      )
    )
    .for("update")
  if (!agent) return null
  const version = agent.currentVersion + 1
  // a schedule keeps the timezone of the account that set it
  const [account] = await scope.tx
    .select({ timezone: accounts.timezone })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
  const schedule =
    config.schedule.kind === "manual"
      ? config.schedule
      : {
          ...config.schedule,
          timezone:
            config.schedule.timezone ??
            account?.timezone ??
            "UTC",
        }
  const [saved] = await scope.tx
    .insert(agentVersions)
    .values({
      ...config,
      schedule: JSON.stringify(schedule),
      accountId: scope.accountId,
      agentId: id,
      version,
    })
    .returning({ createdAt: agentVersions.createdAt })
  // the scheduler counts from the new version's creation
  const nextDue =
    schedule.kind === "manual"
      ? undefined
      : dueTimes(
          schedule,
          account?.timezone ?? "UTC",
          saved.createdAt,
          1
        )[0]
  await scope.tx
    .update(agents)
    .set({
      name: config.name,
      image: config.image,
      currentVersion: version,
      nextDueAt: nextDue ?? null,
    })
    .where(eq(agents.id, id))
  return { id, version }
}

export async function listAgentRows(scope: AccountScope) {
  return scope.tx
    .select()
    .from(agents)
    .where(eq(agents.accountId, scope.accountId))
    .orderBy(desc(agents.createdAt))
}

export async function listAgentVersions(
  scope: AccountScope,
  agentId: string
) {
  return scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.accountId, scope.accountId),
        eq(agentVersions.agentId, agentId)
      )
    )
    .orderBy(asc(agentVersions.version))
}

export async function getAgentVersion(
  scope: AccountScope,
  agentId: string,
  version: number
) {
  const [row] = await scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.accountId, scope.accountId),
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version)
      )
    )
  return row ?? null
}

export async function getAccountTimezone(
  scope: AccountScope
) {
  const [row] = await scope.tx
    .select({ timezone: accounts.timezone })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
  return row?.timezone ?? "UTC"
}

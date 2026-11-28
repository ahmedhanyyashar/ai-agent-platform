import {
  reasonExplanations,
  type ReasonCode,
} from "@/lib/contracts"
import {
  getAgentVersion,
  latestRunRecord,
  type AccountScope,
} from "@/lib/data-access"
import { missingApps } from "@/modules/agents"

// What the agent knows when it answers (FR-58, FR-60): its configuration,
// its latest run as recorded and the apps whose connection is not valid.
export async function chatContext(
  scope: AccountScope,
  agent: {
    id: string
    name: string
    currentVersion: number
  }
) {
  const config = await getAgentVersion(
    scope,
    agent.id,
    agent.currentVersion
  )
  const latest = await latestRunRecord(scope, agent.id)
  const invalidApps = await missingApps(
    scope,
    agent.id,
    agent.currentVersion
  )
  const lines = [
    `You are the agent "${agent.name}". Answer the user's questions about your work. You can only describe and read; never claim to have changed anything.`,
    config
      ? `Objective: ${config.objective}\nInstructions: ${config.instructions}\nOutput format: ${config.outputFormat}\nSchedule: ${config.schedule}`
      : "This agent has no saved configuration.",
  ]
  if (latest) {
    const { run } = latest
    lines.push(
      `Latest run: status ${run.status}, queued ${run.queuedAt.toISOString()}.`
    )
    if (run.failureReason) {
      lines.push(
        `It failed with reason ${run.failureReason}: ${run.failureExplanation ?? reasonExplanations[run.failureReason as ReasonCode] ?? ""}`
      )
    }
    if (latest.events.length > 0) {
      lines.push(
        `Actions taken: ${latest.events.map((e) => `${e.step} (${e.outcome})`).join(", ")}`
      )
    }
    if (latest.result) {
      lines.push(
        `Result: ${JSON.stringify(latest.result.sections)}`
      )
    }
  } else {
    lines.push("The agent has not run yet.")
  }
  return { system: lines.join("\n"), invalidApps }
}

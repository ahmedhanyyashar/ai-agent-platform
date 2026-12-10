import { ChevronLeft } from "lucide-react"
import { cookies } from "next/headers"
import Link from "next/link"

import { CreateAgent } from "@/components/create-agent"
import { withAccount } from "@/lib/data-access"
import { planFor } from "@/modules/account"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// Creation is its own page inside the app shell, one narrow column
// with the way back to the agents list. At the agents quota the
// page says so before any typing.
export default async function NewAgentPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  const plan = context
    ? await withAccount(
        context.db,
        context.accountId,
        planFor
      )
    : null
  const limit =
    plan && plan.agents.used >= plan.agents.quota
      ? plan.agents.quota
      : null
  return (
    <main className="mx-auto flex w-full max-w-160 flex-col gap-3">
      <Link
        href="/agents"
        className="flex items-center gap-1 text-xs text-muted-foreground"
      >
        <ChevronLeft
          aria-hidden="true"
          className="size-3"
        />
        Agents
      </Link>
      <CreateAgent agentLimit={limit} />
    </main>
  )
}

import { cookies } from "next/headers"
import Link from "next/link"

import { RunStarter } from "@/components/run-starter"
import { SignOut } from "@/components/sign-out"
import {
  ensureFirstAgent,
  withAccount,
} from "@/lib/data-access"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function HomePage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const agent = await withAccount(
    context.db,
    context.accountId,
    (scope) => ensureFirstAgent(scope, "No-op agent")
  )
  return (
    <main>
      <h1>Ai Agent Platform</h1>
      <RunStarter agentId={agent.id} />
      <p>
        <Link href="/agents">Agents</Link>{" "}
        <Link href="/apps">Apps</Link>
      </p>
      <SignOut />
    </main>
  )
}

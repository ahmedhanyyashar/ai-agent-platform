import { cookies } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"

import { Button } from "@/components/ui/button"
import { unviewedCount } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// Every page of the signed-in area needs a live session (FR-4).
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) redirect("/sign-in")
  const unviewed = await unviewedCount(
    context.db,
    context.accountId
  )
  return (
    <>
      <header className="border-b">
        <nav
          aria-label="Primary"
          className="mx-auto flex max-w-3xl flex-wrap gap-2 p-2"
        >
          <Button asChild variant="ghost">
            <Link href="/">Home</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/agents">Agents</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/runs">Runs</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/notifications">
              Notifications ({unviewed} new)
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/apps">Apps</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/account">Account</Link>
          </Button>
          <Button asChild>
            <Link href="/agents/new">Create agent</Link>
          </Button>
        </nav>
      </header>
      <div className="mx-auto max-w-3xl p-6">
        {children}
      </div>
      <footer className="mx-auto max-w-3xl p-6">
        <Link href="/privacy">Privacy and terms</Link>
      </footer>
    </>
  )
}

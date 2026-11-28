import { cookies } from "next/headers"
import { redirect } from "next/navigation"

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
  return children
}

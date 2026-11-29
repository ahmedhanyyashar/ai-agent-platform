import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { operatorContext } from "@/server/context"
import { operatorCookie } from "@/server/session"

// Every page of the operator console needs a live operator session (FR-95).
export default async function OperatorLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await operatorContext(
    (await cookies()).get(operatorCookie)?.value
  )
  if (!context) redirect("/operator/sign-in")
  return (
    <div className="mx-auto max-w-4xl p-6">{children}</div>
  )
}

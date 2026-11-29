import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { notificationsFor } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// SRF-12: items until the related run is viewed; opening one marks it
// viewed (PAT-14).
export default async function NotificationsPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const { items } = await notificationsFor(
    context.db,
    context.accountId
  )
  return (
    <main className="flex flex-col gap-6">
      <h1>Notifications</h1>
      {items.length === 0 ? (
        <p>
          Nothing needs your attention. Failed runs and
          expired connections appear here until you view
          them.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((n) => (
            <li key={n.id}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h2>
                      {n.kind === "run_failed"
                        ? "Run failed"
                        : "Connection lost"}{" "}
                      {n.viewed ? null : <Badge>New</Badge>}
                    </h2>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <p>{n.message}</p>
                  <Button asChild variant="outline">
                    <Link
                      href={
                        (n.runId
                          ? `/runs/${n.runId}`
                          : `/apps?viewed=${n.id}`) as Route
                      }
                    >
                      {n.runId ? "Open run" : "Open apps"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

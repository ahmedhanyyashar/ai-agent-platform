import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { notificationsFor } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// Items until the related run is viewed; opening one marks it
// viewed.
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
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              Nothing needs your attention
            </EmptyTitle>
            <EmptyDescription>
              Failed runs and expired connections appear
              here until you view them.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="outline">
              <Link href="/runs">See all runs</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ItemGroup className="gap-2">
          {items.map((n) => (
            <Item
              key={n.id}
              variant="outline"
              className={
                n.kind === "run_failed"
                  ? "border-danger"
                  : "border-warning"
              }
            >
              <ItemContent>
                <ItemTitle>
                  <h2 className="text-sm">
                    {n.kind === "run_failed"
                      ? "Run failed"
                      : "Connection lost"}
                  </h2>
                  {n.viewed ? null : <Badge>New</Badge>}
                </ItemTitle>
                <ItemDescription>
                  {n.message}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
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
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
    </main>
  )
}

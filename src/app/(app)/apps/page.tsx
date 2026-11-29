import { cookies } from "next/headers"

import { DisconnectApp } from "@/components/disconnect-app"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { catalog } from "@/modules/adapters"
import { agentsByApp } from "@/modules/agents"
import {
  authorizationMessages,
  listApps,
  type AuthorizationFailure,
} from "@/modules/connections"
import { markViewed } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

const statusText = {
  connected: "Connected",
  expired: "Expired",
  revoked: "Revoked",
  disconnecting: "Disconnecting",
  not_connected: "Not connected",
}

export default async function AppsPage({
  searchParams,
}: PageProps<"/apps">) {
  const { failed, connected, viewed } = await searchParams
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  if (
    typeof viewed === "string" &&
    /^[0-9a-f-]{36}$/i.test(viewed)
  ) {
    await markViewed(context.db, context.accountId, {
      id: viewed,
    })
  }
  const apps = await listApps(
    context.db,
    context.accountId,
    catalog()
  )
  const usedBy = await agentsByApp(
    context.db,
    context.accountId
  )
  const failure =
    typeof failed === "string" &&
    failed in authorizationMessages
      ? authorizationMessages[
          failed as AuthorizationFailure
        ]
      : null
  return (
    <main className="flex flex-col gap-6">
      <h1>Apps</h1>
      {failure ? (
        <Alert variant="destructive">
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      ) : null}
      {typeof connected === "string" ? (
        <Alert role="status">
          <AlertDescription>Connected.</AlertDescription>
        </Alert>
      ) : null}
      <ul className="flex flex-col gap-3">
        {apps.map((app) => (
          <li key={app.app}>
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>{app.name}</h2>
                </CardTitle>
                <CardAction className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {app.sample
                      ? "Sample app, connected"
                      : app.available
                        ? statusText[app.status]
                        : "Not available"}
                  </Badge>
                  {app.available &&
                  !app.sample &&
                  app.status !== "connected" ? (
                    <Button asChild variant="outline">
                      <a
                        href={`/api/v1/connections/start?app=${encodeURIComponent(app.app)}`}
                      >
                        {app.status === "not_connected"
                          ? `Connect ${app.name}`
                          : `Reconnect ${app.name}`}
                      </a>
                    </Button>
                  ) : null}
                  {!app.sample &&
                  app.status !== "not_connected" ? (
                    <DisconnectApp
                      app={app.app}
                      name={app.name}
                    />
                  ) : null}
                </CardAction>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-1">
                  {app.actions.map((action) => (
                    <li key={action.id}>
                      {action.description} ({action.kind})
                    </li>
                  ))}
                </ul>
                {usedBy[app.app]?.length ? (
                  <p className="text-helper text-muted-foreground">
                    Used by: {usedBy[app.app].join(", ")}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  )
}

import { cookies } from "next/headers"

import { AppIcon } from "@/components/app-icon"
import { DisconnectApp } from "@/components/disconnect-app"
import { RunStarter } from "@/components/run-starter"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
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

const statusVariant = {
  connected: "success",
  expired: "warning",
  revoked: "danger",
  disconnecting: "neutral",
  not_connected: "neutral",
} as const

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
  // the tour points at an app that works, not at one this setup lacks
  const tourApp = apps.find((app) => app.sample) ?? apps[0]
  return (
    <main className="flex flex-col gap-6">
      <h1>Apps</h1>
      {failure ? (
        <Alert variant="destructive">
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      ) : null}
      {typeof connected === "string" ? (
        <Alert variant="success" role="status">
          <AlertDescription>
            {usedBy[connected]?.length
              ? `Connected. ${usedBy[connected]
                  .map((agent) => agent.name)
                  .join(", ")} can work again.`
              : "Connected."}
            {usedBy[connected]?.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {usedBy[connected].map((agent) => (
                  <RunStarter
                    key={agent.id}
                    agentId={agent.id}
                    label={
                      usedBy[connected].length === 1
                        ? "Run it now"
                        : `Run ${agent.name} now`
                    }
                  />
                ))}
              </div>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
      <ItemGroup className="gap-3">
        {apps.map((app) => (
          <Item
            key={app.app}
            variant="outline"
            data-tour={app === tourApp ? "apps" : undefined}
          >
            <ItemMedia>
              <Avatar size="lg">
                <AvatarFallback className="rounded-lg bg-card">
                  <AppIcon app={app.app} name={app.name} />
                </AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>
                <h2 className="text-sm">{app.name}</h2>
                <Badge
                  variant={
                    app.sample
                      ? "success"
                      : app.available
                        ? statusVariant[app.status]
                        : "neutral"
                  }
                >
                  {app.sample
                    ? "Sample app, connected"
                    : app.available
                      ? statusText[app.status]
                      : "Not available"}
                </Badge>
              </ItemTitle>
              <ItemDescription className="line-clamp-none">
                {app.actions
                  .map(
                    (action) =>
                      `${action.description} (${action.kind})`
                  )
                  .join("; ")}
              </ItemDescription>
              {usedBy[app.app]?.length ? (
                <p className="text-xs text-muted-foreground">
                  Used by:{" "}
                  {usedBy[app.app]
                    .map((agent) => agent.name)
                    .join(", ")}
                </p>
              ) : null}
            </ItemContent>
            <ItemActions>
              {app.available &&
              !app.sample &&
              app.status !== "connected" ? (
                <Button
                  asChild
                  variant={
                    app.status === "not_connected"
                      ? "default"
                      : "outline"
                  }
                >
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
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </main>
  )
}

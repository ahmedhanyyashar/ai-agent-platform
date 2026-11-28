import { cookies } from "next/headers"

import { catalog } from "@/modules/adapters"
import {
  authorizationMessages,
  listApps,
  type AuthorizationFailure,
} from "@/modules/connections"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

const statusText = {
  connected: "Connected",
  expired: "Expired",
  revoked: "Revoked",
  not_connected: "Not connected",
}

export default async function AppsPage({
  searchParams,
}: PageProps<"/apps">) {
  const { failed, connected } = await searchParams
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const apps = await listApps(
    context.db,
    context.accountId,
    catalog()
  )
  const failure =
    typeof failed === "string" &&
    failed in authorizationMessages
      ? authorizationMessages[
          failed as AuthorizationFailure
        ]
      : null
  return (
    <main>
      <h1>Apps</h1>
      {failure ? <p role="alert">{failure}</p> : null}
      {typeof connected === "string" ? (
        <p role="status">Connected.</p>
      ) : null}
      <ul>
        {apps.map((app) => (
          <li key={app.app}>
            <h2>{app.name}</h2>
            <p>
              {app.available
                ? statusText[app.status]
                : "Not available"}
            </p>
            <ul>
              {app.actions.map((action) => (
                <li key={action.id}>
                  {action.description} ({action.kind})
                </li>
              ))}
            </ul>
            {app.available ? (
              <a
                href={`/api/v1/connections/start?app=${encodeURIComponent(app.app)}`}
              >
                {app.status === "connected"
                  ? `Reconnect ${app.name}`
                  : `Connect ${app.name}`}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  )
}

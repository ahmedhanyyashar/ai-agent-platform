import { z } from "zod"

import { getRun, withAccount } from "@/lib/data-access"
import { requestContext } from "@/server/context"
import { errorResponse } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { runEventStream } from "@/server/streams"

export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/runs/[id]/stream">
  ) => {
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) {
      return errorResponse(404, "not_found", "No such run.")
    }
    // The browser sends the last event id when it reconnects; it is only a
    // cursor, so a malformed value starts from the beginning.
    const after = Number(
      request.headers.get("last-event-id") ??
        new URL(request.url).searchParams.get("after")
    )
    const context = await requestContext(request)
    if (!context) {
      return errorResponse(
        401,
        "unauthenticated",
        "Sign in to continue."
      )
    }
    const { db, accountId } = context
    if (
      !(await withAccount(db, accountId, (scope) =>
        getRun(scope, id)
      ))
    ) {
      return errorResponse(404, "not_found", "No such run.")
    }
    return new Response(
      runEventStream({
        db,
        accountId,
        runId: id,
        after:
          Number.isInteger(after) && after > 0 ? after : 0,
        signal: request.signal,
      }),
      {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache, no-transform",
          "x-accel-buffering": "no",
        },
      }
    )
  }
)

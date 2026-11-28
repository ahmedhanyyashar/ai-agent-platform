import { z } from "zod"

import {
  getResult,
  getRun,
  withAccount,
} from "@/lib/data-access"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// A run with its result once it has one (FR-53).
export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/runs/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const found = z.uuid().safeParse(id).success
      ? await withAccount(
          context.db,
          context.accountId,
          async (scope) => {
            const run = await getRun(scope, id)
            return run
              ? { run, result: await getResult(scope, id) }
              : null
          }
        )
      : null
    if (!found) {
      return errorResponse(404, "not_found", "No such run.")
    }
    const { run, result } = found
    return Response.json({
      id: run.id,
      agentId: run.agentId,
      agentVersion: run.agentVersion,
      status: run.status,
      failureReason: run.failureReason,
      failureExplanation: run.failureExplanation,
      queuedAt: run.queuedAt,
      startedAt: run.startedAt,
      endedAt: run.endedAt,
      result: result
        ? {
            sections: result.sections,
            references: result.references,
          }
        : null,
    })
  }
)

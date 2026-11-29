import { z } from "zod"

import {
  requestRunBody,
  type ApiError,
} from "@/lib/contracts"
import { listRunEntries, requestRun } from "@/modules/runs"
import { requestContext } from "@/server/context"
import { errorResponse } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const POST = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) {
    return errorResponse(
      401,
      "unauthenticated",
      "Sign in to continue."
    )
  }
  const parsed = requestRunBody.safeParse(
    await request.json().catch(() => undefined)
  )
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "The request needs an agentId."
    )
  }
  const { db, accountId } = context
  const result = await requestRun(
    db,
    accountId,
    parsed.data.agentId,
    {
      idempotencyKey:
        request.headers.get("idempotency-key") ?? undefined,
    }
  )
  if (!result) {
    return errorResponse(404, "not_found", "No such agent.")
  }
  if (!result.ok) {
    return Response.json(
      {
        reason: "invalid_request",
        message: result.message,
        details: { condition: result.condition },
      } satisfies ApiError,
      { status: 409 }
    )
  }
  return Response.json(
    { id: result.run.id },
    { status: result.repeated ? 200 : 201 }
  )
})

const listQuery = z.object({
  agentId: z.uuid().optional(),
  status: z
    .enum([
      "queued",
      "running",
      "completed",
      "failed",
      "cancelled",
      "skipped",
    ])
    .optional(),
  before: z.coerce.date().optional(),
})

// FR-49: the account's runs, filterable by agent and status.
export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) {
    return errorResponse(
      401,
      "unauthenticated",
      "Sign in to continue."
    )
  }
  const parsed = listQuery.safeParse(
    Object.fromEntries(new URL(request.url).searchParams)
  )
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "The filter is not valid."
    )
  }
  return Response.json(
    await listRunEntries(
      context.db,
      context.accountId,
      parsed.data
    )
  )
})

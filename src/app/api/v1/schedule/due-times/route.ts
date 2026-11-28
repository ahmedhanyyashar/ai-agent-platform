import { z } from "zod"

import { previewDueTimes } from "@/modules/runs"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// CR-14: the next due times of a schedule, in the account's timezone, before
// it is saved.
export const POST = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const body = z
    .object({ schedule: z.unknown() })
    .safeParse(await request.json().catch(() => null))
  if (!body.success) {
    return errorResponse(
      400,
      "invalid_request",
      "A schedule is needed."
    )
  }
  return Response.json(
    await previewDueTimes(
      context.db,
      context.accountId,
      body.data.schedule
    )
  )
})

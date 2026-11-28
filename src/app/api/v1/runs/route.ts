import { requestRunBody } from "@/lib/contracts"
import {
  getAgent,
  isUniqueViolation,
} from "@/lib/data-access"
import { requestRun } from "@/modules/runs"
import { requestContext } from "@/server/context"
import { errorResponse } from "@/server/errors"

export async function POST(request: Request) {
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
  const { db, accountId } = await requestContext()
  const { agentId } = parsed.data
  if (!(await getAgent(db, accountId, agentId))) {
    return errorResponse(404, "not_found", "No such agent.")
  }
  try {
    const run = await requestRun(db, { accountId, agentId })
    return Response.json({ id: run.id }, { status: 201 })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    return errorResponse(
      409,
      "invalid_request",
      "This agent already has a run in progress."
    )
  }
}

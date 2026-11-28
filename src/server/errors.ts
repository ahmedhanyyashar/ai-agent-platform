import type { ApiError } from "@/lib/contracts"

export function errorResponse(
  status: number,
  reason: ApiError["reason"],
  message: string
) {
  return Response.json(
    { reason, message } satisfies ApiError,
    {
      status,
    }
  )
}

import { loadConfig } from "@/lib/config"
import {
  createLogger,
  newRequestId,
  withCorrelation,
} from "@/lib/telemetry"

let log: ReturnType<typeof createLogger> | undefined

// Gives a route handler a correlation id (the caller's `x-request-id` or a
// new one), logs its outcome and returns the id in the response. The
// account is added once the session names it (SL-5).
export function withRequestContext<A extends unknown[]>(
  handler: (
    request: Request,
    ...rest: A
  ) => Promise<Response>
) {
  return (request: Request, ...rest: A) => {
    const requestId =
      request.headers.get("x-request-id") ?? newRequestId()
    return withCorrelation({ requestId }, async () => {
      log ??= createLogger(
        { app: "web" },
        loadConfig("web").env.LOG_LEVEL
      )
      const url = new URL(request.url)
      try {
        const response = await handler(request, ...rest)
        log.info("request handled", {
          method: request.method,
          path: url.pathname,
          status: response.status,
        })
        response.headers.set("x-request-id", requestId)
        return response
      } catch (error) {
        log.error("request failed", {
          method: request.method,
          path: url.pathname,
          error,
        })
        throw error
      }
    })
  }
}

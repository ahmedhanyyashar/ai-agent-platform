import {
  issueRunTokenResponse,
  performActionResponse,
  type PerformActionRequest,
  type PerformActionResponse,
} from "@/lib/contracts"
import { currentCorrelation } from "@/lib/telemetry"

export type GatewayClient = {
  // a signal that aborts abandons the call in flight
  issueToken(
    runId: string,
    signal?: AbortSignal
  ): Promise<string>
  perform(
    request: PerformActionRequest,
    signal?: AbortSignal
  ): Promise<PerformActionResponse>
}

// The request and run ids travel with the call, so the gateway's log
// entries carry the same ids as the worker's.
function correlationHeaders() {
  const { requestId, runId } = currentCorrelation()
  return {
    "content-type": "application/json",
    ...(requestId && { "x-request-id": requestId }),
    ...(runId && { "x-run-id": runId }),
  }
}

export function createGatewayClient(
  baseUrl: string,
  workerCredential: string,
  fetchImpl: typeof fetch = fetch
): GatewayClient {
  return {
    async issueToken(runId, signal) {
      const response = await fetchImpl(
        new URL("/run-tokens", baseUrl),
        {
          method: "POST",
          headers: {
            ...correlationHeaders(),
            authorization: `Bearer ${workerCredential}`,
          },
          body: JSON.stringify({ runId }),
          signal,
        }
      )
      if (!response.ok) {
        throw new Error(
          `gateway answered ${response.status}`
        )
      }
      return issueRunTokenResponse.parse(
        await response.json()
      ).runToken
    },
    async perform(request, signal) {
      const response = await fetchImpl(
        new URL("/actions", baseUrl),
        {
          method: "POST",
          headers: correlationHeaders(),
          body: JSON.stringify(request),
          signal,
        }
      )
      if (!response.ok) {
        throw new Error(
          `gateway answered ${response.status}`
        )
      }
      return performActionResponse.parse(
        await response.json()
      )
    },
  }
}

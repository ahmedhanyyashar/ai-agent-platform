import {
  performActionResponse,
  type PerformActionRequest,
  type PerformActionResponse,
} from "@/lib/contracts"

export type GatewayClient = {
  perform(
    request: PerformActionRequest
  ): Promise<PerformActionResponse>
}

export function createGatewayClient(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch
): GatewayClient {
  return {
    async perform(request) {
      const response = await fetchImpl(
        new URL("/actions", baseUrl),
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(request),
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

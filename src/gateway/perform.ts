import type {
  PerformActionRequest,
  PerformActionResponse,
} from "@/lib/contracts"

import { fakeAdapter, type Adapter } from "./fake-adapter"

const adapters: Adapter[] = [fakeAdapter]

export function performAction(
  request: PerformActionRequest
): PerformActionResponse {
  const adapter = adapters.find(
    (a) => a.app === request.app
  )
  if (!adapter) {
    return {
      status: "refused",
      reason: `unknown app ${request.app}`,
    }
  }
  return adapter.perform(request.action, request.arguments)
}

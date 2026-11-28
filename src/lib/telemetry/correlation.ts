import { AsyncLocalStorage } from "node:async_hooks"
import { randomUUID } from "node:crypto"

// The ids that tie a log entry to its request, run and account.
export type Correlation = {
  requestId?: string
  runId?: string
  accountId?: string
  workerId?: string
}

const storage = new AsyncLocalStorage<Correlation>()

export function withCorrelation<T>(
  ids: Correlation,
  fn: () => T
): T {
  return storage.run({ ...storage.getStore(), ...ids }, fn)
}

export function currentCorrelation(): Correlation {
  return storage.getStore() ?? {}
}

export function newRequestId() {
  return randomUUID()
}

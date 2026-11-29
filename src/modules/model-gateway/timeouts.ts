// A call that outlives its time limit is aborted; the caller sees a
// transient failure (FR-52).
export class CallTimeout extends Error {}

// A signal that aborts when the time limit passes or the caller's signal
// (the run's) does.
export function limitedSignal(
  ms: number,
  outer?: AbortSignal
) {
  const limit = AbortSignal.timeout(ms)
  return outer ? AbortSignal.any([limit, outer]) : limit
}

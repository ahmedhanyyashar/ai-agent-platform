// A call that outlives its time limit is aborted; the caller sees a
// transient failure (FR-52).
export class CallTimeout extends Error {}

export async function withTimeout<T>(
  ms: number,
  work: (signal: AbortSignal) => Promise<T>
) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await Promise.race([
      work(controller.signal),
      new Promise<never>((_, reject) =>
        controller.signal.addEventListener("abort", () =>
          reject(new CallTimeout("the call timed out"))
        )
      ),
    ])
  } finally {
    clearTimeout(timer)
  }
}

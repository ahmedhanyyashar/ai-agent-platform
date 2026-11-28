export type Level = "debug" | "info" | "warn" | "error"

const rank: Record<Level, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

export type Logger = Record<
  Level,
  (
    message: string,
    fields?: Record<string, unknown>
  ) => void
>

// One JSON object per line on standard output.
export function createLogger(
  context: Record<string, unknown>,
  level: Level = "info"
): Logger {
  const write =
    (at: Level): Logger[Level] =>
    (message, fields) => {
      if (rank[at] < rank[level]) return
      process.stdout.write(
        `${JSON.stringify({
          time: new Date().toISOString(),
          level: at,
          message,
          ...context,
          ...fields,
        })}\n`
      )
    }
  return {
    debug: write("debug"),
    info: write("info"),
    warn: write("warn"),
    error: write("error"),
  }
}

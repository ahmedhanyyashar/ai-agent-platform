import { currentCorrelation } from "./correlation"
import { redact } from "./redact"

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

export type Sink = (line: string) => void

const stdout: Sink = (line) => process.stdout.write(line)

// One JSON object per line. Every entry carries the correlation ids of the
// request or run in progress, and every field passes through the redaction
// filter before it is written.
export function createLogger(
  context: Record<string, unknown>,
  level: Level = "info",
  sink: Sink = stdout
): Logger {
  const write =
    (at: Level): Logger[Level] =>
    (message, fields) => {
      if (rank[at] < rank[level]) return
      sink(
        `${JSON.stringify({
          time: new Date().toISOString(),
          level: at,
          message: redact(message),
          ...(redact({
            ...context,
            ...currentCorrelation(),
            ...fields,
          }) as object),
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

import { schedule, type Schedule } from "@/lib/contracts"

import { dueTimes, isValidTimezone } from "./evaluate"

export type Problem = { field: string; message: string }

// FR-34: a schedule that cannot be kept is refused and the problem named: a
// one-time schedule in the past, a recurrence without its unit or time, an
// unknown timezone.
export function validateSchedule(
  input: unknown,
  timezone: string,
  now = new Date()
):
  | { ok: true; schedule: Schedule }
  | { ok: false; problems: Problem[] } {
  const parsed = schedule.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((issue) => ({
        field:
          issue.path.length > 0
            ? String(issue.path[0])
            : "kind",
        message: issue.message,
      })),
    }
  }
  const value = parsed.data
  const zone =
    ("timezone" in value && value.timezone) || timezone
  if (!isValidTimezone(zone)) {
    return {
      ok: false,
      problems: [
        {
          field: "timezone",
          message: "That timezone is not known.",
        },
      ],
    }
  }
  if (
    value.kind === "once" &&
    dueTimes(value, zone, now, 1).length === 0
  ) {
    return {
      ok: false,
      problems: [
        {
          field: "at",
          message: "That date and time are in the past.",
        },
      ],
    }
  }
  return { ok: true, schedule: value }
}

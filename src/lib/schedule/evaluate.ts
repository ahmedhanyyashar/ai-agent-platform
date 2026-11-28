import type { Schedule } from "@/lib/contracts"

function parts(at: Date, timeZone: string) {
  const out: Record<string, number> = {}
  for (const p of new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(at)) {
    if (p.type !== "literal") out[p.type] = Number(p.value)
  }
  return out as {
    year: number
    month: number
    day: number
    hour: number
    minute: number
  }
}

function offsetMs(at: Date, timeZone: string) {
  const p = parts(at, timeZone)
  return (
    Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) -
    Math.floor(at.getTime() / 60_000) * 60_000
  )
}

// The instant of a wall-clock time in a zone. A local time that does not
// exist (the clocks skip it) moves forward to the next valid time (BR-14).
export function zonedInstant(
  y: number,
  m: number,
  d: number,
  h: number,
  mi: number,
  timeZone: string
) {
  const wall = Date.UTC(y, m - 1, d, h, mi)
  let utc = wall - offsetMs(new Date(wall), timeZone)
  utc = wall - offsetMs(new Date(utc), timeZone)
  const back = parts(new Date(utc), timeZone)
  const got = Date.UTC(
    back.year,
    back.month - 1,
    back.day,
    back.hour,
    back.minute
  )
  // in a gap the instant shows a different wall time: move forward by it
  return new Date(got < wall ? utc + (wall - got) : utc)
}

const daysIn = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 0)).getUTCDate()

// 0 is Monday
const weekday = (y: number, m: number, d: number) =>
  (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7

export function isValidTimezone(name: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name })
    return true
  } catch {
    return false
  }
}

// The next `count` due times after `after` as instants (FR-33). A monthly
// schedule on a day the month lacks runs on the month's last day.
export function dueTimes(
  schedule: Schedule,
  timeZone: string,
  after: Date,
  count: number
): Date[] {
  if (schedule.kind === "manual") return []
  const tz =
    ("timezone" in schedule && schedule.timezone) ||
    timeZone
  if (schedule.kind === "once") {
    const [date, time] = schedule.at.split("T")
    const [y, m, d] = date.split("-").map(Number)
    const [h, mi] = time.split(":").map(Number)
    const at = zonedInstant(y, m, d, h, mi, tz)
    return at > after ? [at] : []
  }
  const [h, mi] = schedule.time.split(":").map(Number)
  const start = parts(after, tz)
  const out: Date[] = []
  // a day at a time from the local day of `after`; 800 days covers a
  // monthly schedule on the 31st
  for (let i = 0; i < 800 && out.length < count; i++) {
    const day = new Date(
      Date.UTC(start.year, start.month - 1, start.day + i)
    )
    const y = day.getUTCFullYear()
    const m = day.getUTCMonth() + 1
    const d = day.getUTCDate()
    const hit =
      schedule.kind === "daily" ||
      (schedule.kind === "weekly" &&
        schedule.days.includes(weekday(y, m, d))) ||
      (schedule.kind === "monthly" &&
        d === Math.min(schedule.day, daysIn(y, m)))
    if (!hit) continue
    const at = zonedInstant(y, m, d, h, mi, tz)
    if (at > after) out.push(at)
  }
  return out
}

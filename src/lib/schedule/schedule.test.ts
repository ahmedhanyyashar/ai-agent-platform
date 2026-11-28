import { describe, expect, it } from "vitest"

import type { Schedule } from "@/lib/contracts"

import { describeSchedule } from "./describe"
import { dueTimes } from "./evaluate"
import { validateSchedule } from "./validate"

const after = new Date("2026-11-30T12:00:00Z") // a Monday

const cases: {
  name: string
  schedule: Schedule
  timezone: string
  next: string[]
}[] = [
  {
    name: "daily 09:00 in Berlin (UTC+1 in winter)",
    schedule: { kind: "daily", time: "09:00" },
    timezone: "Europe/Berlin",
    next: [
      "2026-12-01T08:00:00.000Z",
      "2026-12-02T08:00:00.000Z",
    ],
  },
  {
    name: "daily 09:00 in New York (UTC-5 in winter)",
    schedule: { kind: "daily", time: "09:00" },
    timezone: "America/New_York",
    next: [
      "2026-11-30T14:00:00.000Z",
      "2026-12-01T14:00:00.000Z",
    ],
  },
  {
    name: "daily 08:00 in Kolkata (UTC+5:30)",
    schedule: { kind: "daily", time: "08:00" },
    timezone: "Asia/Kolkata",
    next: [
      "2026-12-01T02:30:00.000Z",
      "2026-12-02T02:30:00.000Z",
    ],
  },
  {
    name: "weekly Monday and Wednesday 09:00 in Berlin",
    schedule: {
      kind: "weekly",
      days: [0, 2],
      time: "09:00",
    },
    timezone: "Europe/Berlin",
    next: [
      "2026-12-02T08:00:00.000Z",
      "2026-12-07T08:00:00.000Z",
    ],
  },
  {
    name: "monthly on the 31st falls on the last day of a short month",
    schedule: { kind: "monthly", day: 31, time: "10:00" },
    timezone: "UTC",
    next: [
      "2026-12-31T10:00:00.000Z",
      "2027-01-31T10:00:00.000Z",
      "2027-02-28T10:00:00.000Z",
    ],
  },
  {
    name: "once in the future",
    schedule: { kind: "once", at: "2026-12-24T18:00" },
    timezone: "Europe/Berlin",
    next: ["2026-12-24T17:00:00.000Z"],
  },
  {
    name: "once in the past",
    schedule: { kind: "once", at: "2026-11-01T18:00" },
    timezone: "UTC",
    next: [],
  },
  {
    name: "manual",
    schedule: { kind: "manual" },
    timezone: "UTC",
    next: [],
  },
  {
    name: "today's time already passed moves to tomorrow",
    schedule: { kind: "daily", time: "11:00" },
    timezone: "UTC",
    next: ["2026-12-01T11:00:00.000Z"],
  },
]

describe("dueTimes", () => {
  it.each(cases)(
    "FR-33: $name",
    ({ schedule, timezone, next }) => {
      expect(
        dueTimes(
          schedule,
          timezone,
          after,
          next.length || 1
        ).map((d) => d.toISOString())
      ).toEqual(next)
    }
  )

  it("BR-14: a local time the clocks skip moves to the next valid time", () => {
    // Berlin skips 02:00 to 03:00 on 2027-03-28
    const [at] = dueTimes(
      { kind: "once", at: "2027-03-28T02:30" },
      "Europe/Berlin",
      after,
      1
    )
    expect(at.toISOString()).toBe(
      "2027-03-28T01:30:00.000Z"
    )
  })
})

describe("daylight changes", () => {
  const daily = {
    kind: "daily" as const,
    time: "02:30",
  }
  const iso = (from: string, n: number) =>
    dueTimes(daily, "Europe/Berlin", new Date(from), n).map(
      (d) => d.toISOString()
    )

  it("FR-38: the local time holds across the autumn change, which has 02:30 twice and runs once", () => {
    expect(iso("2026-10-24T12:00:00Z", 3)).toEqual([
      "2026-10-25T01:30:00.000Z",
      "2026-10-26T01:30:00.000Z",
      "2026-10-27T01:30:00.000Z",
    ])
  })

  it("FR-38: the day that skips 02:30 has one run at the next valid time, and the next day is back on 02:30", () => {
    expect(iso("2027-03-26T12:00:00Z", 3)).toEqual([
      "2027-03-27T01:30:00.000Z",
      "2027-03-28T01:30:00.000Z",
      "2027-03-29T00:30:00.000Z",
    ])
  })

  it("FR-6: the same schedule is due at the new zone's local time", () => {
    const at = new Date("2026-06-01T00:00:00Z")
    const first = (tz: string) =>
      dueTimes(
        { kind: "daily", time: "08:00" },
        tz,
        at,
        1
      )[0].toISOString()
    expect(first("Europe/Berlin")).toBe(
      "2026-06-01T06:00:00.000Z"
    )
    expect(first("America/New_York")).toBe(
      "2026-06-01T12:00:00.000Z"
    )
  })
})

describe("validateSchedule", () => {
  const now = new Date("2026-11-30T12:00:00Z")

  it("FR-34: a one-time schedule in the past is refused and the date is named", () => {
    expect(
      validateSchedule(
        { kind: "once", at: "2026-11-29T10:00" },
        "UTC",
        now
      )
    ).toMatchObject({
      ok: false,
      problems: [{ field: "at" }],
    })
  })

  it("FR-34: a recurrence without its unit or time is refused with the problem named", () => {
    expect(
      validateSchedule({ kind: "daily" }, "UTC", now)
    ).toMatchObject({
      ok: false,
      problems: [{ field: "time" }],
    })
    expect(
      validateSchedule(
        { kind: "weekly", days: [], time: "09:00" },
        "UTC",
        now
      )
    ).toMatchObject({
      ok: false,
      problems: [{ field: "days" }],
    })
    expect(
      validateSchedule(
        { kind: "monthly", time: "09:00" },
        "UTC",
        now
      )
    ).toMatchObject({
      ok: false,
      problems: [{ field: "day" }],
    })
  })

  it("FR-34: an unknown timezone is refused", () => {
    expect(
      validateSchedule(
        {
          kind: "daily",
          time: "09:00",
          timezone: "Mars/Base",
        },
        "UTC",
        now
      )
    ).toMatchObject({
      ok: false,
      problems: [{ field: "timezone" }],
    })
  })

  it("accepts a valid recurrence", () => {
    expect(
      validateSchedule(
        { kind: "daily", time: "09:00" },
        "UTC",
        now
      )
    ).toMatchObject({ ok: true })
  })
})

describe("describeSchedule", () => {
  it("restates the schedule in words", () => {
    expect(
      describeSchedule({
        kind: "weekly",
        days: [2, 0],
        time: "09:00",
      })
    ).toBe("Runs every Monday, Wednesday at 09:00.")
    expect(describeSchedule({ kind: "manual" })).toBe(
      "Runs only when you start it."
    )
  })
})

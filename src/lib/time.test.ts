import { describe, expect, it } from "vitest"

import { formatTime } from "./time"

describe("formatTime", () => {
  // 22:30 UTC on 1 March is already 2 March in Auckland (UTC+13)
  const late = "2026-03-01T22:30:00Z"

  it("FR-2: shows a time near midnight on the account's date and hour", () => {
    expect(formatTime(late, "Pacific/Auckland")).toBe(
      "2 Mar 2026, 11:30"
    )
    expect(formatTime(late, "America/Los_Angeles")).toBe(
      "1 Mar 2026, 14:30"
    )
    expect(
      formatTime(late, "Pacific/Auckland", "time")
    ).toBe("11:30:00")
  })

  it("FR-2: shows UTC for a zone it does not know", () => {
    expect(formatTime(late, "Nowhere/Else")).toBe(
      "1 Mar 2026, 22:30"
    )
  })
})

import { describe, expect, it } from "vitest"

import { clientAddress, originOf } from "./demo"

describe("clientAddress", () => {
  it("P-24: takes the entry the trusted proxy appended, from the right", () => {
    expect(clientAddress("1.1.1.1, 2.2.2.2", 1)).toBe(
      "2.2.2.2"
    )
    expect(clientAddress("fake, 1.1.1.1, 2.2.2.2", 2)).toBe(
      "1.1.1.1"
    )
    expect(clientAddress("2.2.2.2", 1)).toBe("2.2.2.2")
  })

  it("P-24: is unknown without a trusted proxy, a header or enough entries", () => {
    expect(clientAddress("2.2.2.2", 0)).toBeNull()
    expect(clientAddress(null, 1)).toBeNull()
    expect(clientAddress("2.2.2.2", 2)).toBeNull()
    expect(originOf(null)).toBeNull()
    expect(originOf(" ")).toBeNull()
  })
})

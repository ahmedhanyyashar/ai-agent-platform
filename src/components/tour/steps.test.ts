import { afterEach, describe, expect, it, vi } from "vitest"

import { appTourSteps } from "./steps"

function respond(agents: object[], entries: object[]) {
  vi.stubGlobal("fetch", async (url: string) =>
    Response.json(
      url === "/api/v1/agents" ? agents : { entries }
    )
  )
}

const paths = async () =>
  (await appTourSteps()).map((step) => step.path)

describe("app tour steps", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("walks five pages using the account's agent and run", async () => {
    respond([{ id: "a1" }], [{ id: "r1" }])
    expect(await paths()).toEqual([
      "/",
      "/agents/new",
      "/agents/a1",
      "/runs/r1",
      "/apps",
    ])
  })

  it("leaves out agent and run steps for an empty account", async () => {
    respond([], [])
    expect(await paths()).toEqual(["/agents/new", "/apps"])
  })

  it("keeps the fixed steps when the lists cannot be read", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("offline")
    })
    expect(await paths()).toEqual(["/agents/new", "/apps"])
  })
})

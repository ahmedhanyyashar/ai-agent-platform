import {
  addEvent,
  demoAccountId,
  seedAgent,
  seedRunningRun,
} from "../support/stack"
import { expect, test } from "../support/test"

// SL-38, FR-62, NFR-11: no page scrolls sideways, at the width of the
// project it runs in (the narrow project is 360 pixels wide).
test("no surface scrolls horizontally", async ({
  page,
}) => {
  test.setTimeout(120_000)
  const wide: string[] = []
  const check = async (path: string) => {
    await page.goto(path)
    await expect(page.locator("main")).toBeVisible()
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
    if (overflow > 0) wide.push(`${path} by ${overflow}px`)
  }

  await check("/sign-in")
  await check("/privacy")
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()
  const agentId = await seedAgent(
    accountId,
    "Inbox digest",
    [{ app: "mail", actions: ["read_mail"] }]
  )
  const runId = await seedRunningRun(accountId, agentId)
  await addEvent(accountId, runId, 1, "mail.read_mail")

  for (const path of [
    "/",
    "/agents",
    "/agents/new",
    `/agents/${agentId}`,
    `/agents/${agentId}/chat`,
    "/runs",
    `/runs/${runId}`,
    "/apps",
    "/notifications",
    "/account",
  ]) {
    await check(path)
  }
  expect(wide).toEqual([])
})

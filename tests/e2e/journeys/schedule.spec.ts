import {
  demoAccountId,
  pool,
  seedAgent,
} from "../support/stack"
import { expect, test } from "../support/test"

// The schedule is set in the editor on the agent's Setup tab and the next
// due time shows on the Overview. A due run is not covered here.
test("a user sets a schedule and the next due time shows", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()
  const agentId = await seedAgent(
    accountId,
    "Scheduled digest"
  )

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await page.getByRole("radio", { name: "Daily" }).click()
  // a time two minutes ago in the zone the account holds
  const { rows: zone } = await pool.query(
    "select timezone from accounts where id = $1",
    [accountId]
  )
  const due = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone[0].timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(Date.now() - 2 * 60_000))
  await page.getByLabel("Time").fill(due)
  await expect(
    page.getByText(/next due/i).first()
  ).toBeVisible()
  await page
    .getByRole("button", { name: "Save changes" })
    .click()
  await expect(
    page.getByText("Saved").first()
  ).toBeVisible()

  await page.getByRole("tab", { name: "Overview" }).click()
  await expect(page.getByText(/Next due: /)).toBeVisible()
})

test("a schedule in the past is named as a problem in the editor", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  const accountId = await demoAccountId()
  const agentId = await seedAgent(
    accountId,
    "Invalid schedule"
  )
  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await page.getByRole("radio", { name: "Once" }).click()
  await page
    .getByLabel("Date and time")
    .fill("2001-01-01T09:00")
  // the editor names the problem as the date is typed, before any save
  await expect(
    page.getByRole("alert").filter({
      hasText: "That date and time are in the past.",
    })
  ).toBeVisible()

  // the server refuses the save: the field is marked, focused and the
  // reason shows beside it
  await page
    .getByRole("button", { name: "Save changes" })
    .click()
  const at = page.getByLabel("Date and time")
  await expect(at).toHaveAttribute("aria-invalid", "true")
  await expect(at).toBeFocused()
  await expect(page.locator("#schedule-error")).toHaveText(
    "That date and time are in the past."
  )
})

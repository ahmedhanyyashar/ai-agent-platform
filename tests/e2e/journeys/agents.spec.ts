import { demoAccountId, seedAgent } from "../support/stack"
import { expect, test } from "../support/test"

// SL-9, SL-18: an agent is edited into a new version, paused, resumed and
// deleted from its screen. The agent is seeded because creating one needs
// the reasoning service.
test("a user edits, pauses, resumes and deletes an agent", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const agentId = await seedAgent(
    await demoAccountId(),
    "Inbox digest"
  )

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  await expect(
    page.getByText("Version 1: Inbox digest")
  ).toBeVisible()
  // the form is controlled: a fill before hydration is put back to the old
  // value, so the edit is repeated until a saved version carries the new name
  await expect(async () => {
    await page.getByLabel("Name").fill("Morning digest")
    await page
      .getByRole("button", { name: "Save changes" })
      .click()
    await expect(
      page.getByText(/Version \d+: Morning digest/)
    ).toBeVisible({ timeout: 3_000 })
  }).toPass()

  await page
    .getByRole("button", { name: "Pause agent" })
    .click()
  await expect(
    page.getByText("Paused").first()
  ).toBeVisible()
  await page
    .getByRole("button", { name: "Resume agent" })
    .click()
  await expect(
    page.getByRole("button", { name: "Pause agent" })
  ).toBeVisible()

  await page
    .getByRole("button", { name: "Delete agent" })
    .click()
  await expect(page.getByRole("alertdialog")).toContainText(
    "removes its schedule, runs, results and chat"
  )
  await page
    .getByRole("button", { name: "Delete permanently" })
    .click()
  await expect(page).toHaveURL(/\/agents$/)
  await expect(
    page.getByText("Morning digest")
  ).toHaveCount(0)
})

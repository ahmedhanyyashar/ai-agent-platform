import {
  demoAccountId,
  pool,
  seedAgent,
  seedConnection,
} from "../support/stack"
import { expect, test } from "../support/test"

// Unsaved edits ask before the visitor leaves, and an app that
// is connected again names the agents that work again.
test("a user is asked before leaving unsaved edits, and a reconnected app names its agents", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()
  const agentId = await seedAgent(accountId, "Inbox digest")
  const watcherId = await seedAgent(
    accountId,
    "Repo watcher",
    [{ app: "github", actions: ["read_repo"] }]
  )

  await page.goto(`/agents/${agentId}`)
  await page.getByRole("tab", { name: "Setup" }).click()
  // the form is controlled, so the edit is repeated until the dialog opens
  await expect(async () => {
    await page.getByLabel("Name").fill("Morning digest")
    await page
      .getByRole("link", { name: "Agents" })
      .first()
      .click()
    await expect(page.getByRole("alertdialog")).toBeVisible(
      {
        timeout: 2_000,
      }
    )
  }).toPass()
  await expect(page.getByRole("alertdialog")).toContainText(
    "Leave without saving?"
  )
  await page
    .getByRole("button", { name: "Keep editing" })
    .click()
  await expect(page).toHaveURL(`/agents/${agentId}`)
  await page
    .getByRole("link", { name: "Agents" })
    .first()
    .click()
  await page.getByRole("button", { name: "Leave" }).click()
  await expect(page).toHaveURL(/\/agents$/)

  // the connection the visitor has just made
  await seedConnection(accountId, "github")
  await page.goto("/apps?connected=github")
  await expect(
    page.getByText("Repo watcher can work again.")
  ).toBeVisible()
  // the button starts a run of the named agent
  await page
    .getByRole("button", { name: "Run it now" })
    .click()
  await expect(page).toHaveURL(/\/runs\/[0-9a-f-]{36}$/)
  const { rows } = await pool.query(
    "select agent_id from runs where id = $1",
    [page.url().split("/").pop()]
  )
  expect(rows[0].agent_id).toBe(watcherId)
})

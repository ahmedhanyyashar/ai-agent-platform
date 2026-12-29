import {
  demoAccountId,
  pool,
  seedAgent,
  seedConnection,
} from "../support/stack"
import { expect, test } from "../support/test"

// Disconnecting an app asks first, answers whether the app confirmed
// the revocation, deletes the connection and leaves dependent agents needing
// a connection. The development stack has no GitHub client, so the app does
// not confirm.
test("a user disconnects an app and its agent needs a connection", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()
  await seedConnection(accountId, "github")
  const agentId = await seedAgent(
    accountId,
    "Issue digest",
    [{ app: "github", actions: ["list_issues"] }]
  )

  await page.goto(`/agents/${agentId}`)
  await expect(
    page.getByText("Needs connection")
  ).toHaveCount(0)

  await page.goto("/apps")
  await page
    .getByRole("button", { name: "Disconnect GitHub" })
    .click()
  await expect(page.getByRole("alertdialog")).toContainText(
    "need a connection again"
  )
  const [response] = await Promise.all([
    page.waitForResponse(/\/api\/v1\/connections\/github/),
    page
      .getByRole("button", {
        name: "Disconnect permanently",
      })
      .click(),
  ])
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ revoked: false })
  await expect(
    page.getByRole("button", { name: "Disconnect GitHub" })
  ).toHaveCount(0)
  const { rows } = await pool.query(
    "select count(*)::int n from connections where account_id = $1",
    [accountId]
  )
  expect(rows[0].n).toBe(0)

  // let the refresh after the disconnect finish before leaving the page
  await page.waitForLoadState("networkidle")
  await page.goto(`/agents/${agentId}`)
  // The accessibility tree holds the text once. While the page streams in,
  // React keeps a hidden copy of it in a template element for a moment, so
  // the check goes by role, which leaves hidden elements out.
  await expect(
    page.getByRole("alert").filter({
      hasText: /Needs connection/,
    })
  ).toHaveCount(1)
})

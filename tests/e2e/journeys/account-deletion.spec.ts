import {
  demoAccountId,
  pool,
  seedAgent,
} from "../support/stack"
import { expect, test } from "../support/test"

// SL-27: deleting the account from the account screen signs the user out and
// the worker then removes the account and its data.
test("a user deletes the account and its data goes", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()
  await seedAgent(accountId, "Inbox digest")

  await page.goto("/account")
  await page
    .getByRole("button", { name: "Delete account" })
    .click()
  await expect(
    page.getByText("This cannot be undone.")
  ).toBeVisible()
  await page
    .getByRole("button", {
      name: "Delete account permanently",
    })
    .click()
  await expect(page).toHaveURL(/\/sign-in/)

  await expect
    .poll(
      async () =>
        (
          await pool.query(
            "select (select count(*) from accounts where id = $1) + (select count(*) from agents where account_id = $1) as n",
            [accountId]
          )
        ).rows[0].n,
      { timeout: 45_000 }
    )
    .toBe("0")
})

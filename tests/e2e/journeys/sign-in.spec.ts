import { expect, test } from "../support/test"

// SL-5, SL-47: the sign-in page, the demo sign-in, the session guard and
// sign-out. A provider sign-in needs an identity provider the development
// stack does not have; it is covered by the account integration tests.
test("a visitor signs in with the demo, is guarded, and signs out", async ({
  page,
}) => {
  await page.goto("/agents")
  await expect(page).toHaveURL(/\/sign-in/)

  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  await expect(
    page.getByRole("heading", { name: "Home" })
  ).toBeVisible()
  await expect(
    page.getByText("No agents yet")
  ).toBeVisible()

  await page
    .getByRole("button", { name: "Account" })
    .click()
  await Promise.all([
    page.waitForURL(/\/sign-in/),
    page
      .getByRole("menuitem", { name: "Sign out" })
      .click(),
  ])
  await page.goto("/agents")
  await expect(page).toHaveURL(/\/sign-in/)
})

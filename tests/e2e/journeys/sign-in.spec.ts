import { expect, test } from "../support/test"

// The sign-in page, the demo sign-in, the session guard and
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
    page.getByRole("heading", {
      level: 1,
      name: /^Good (morning|afternoon|evening)/,
    })
  ).toBeVisible()
  // the demo account starts with a sample workspace
  await expect(
    page.getByText("Morning inbox digest").first()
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

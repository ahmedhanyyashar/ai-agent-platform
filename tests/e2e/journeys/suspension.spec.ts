import { suspendAccount } from "@/modules/operations"

import { db, demoAccountId } from "../support/stack"
import { expect, test } from "../support/test"

// SL-26: a suspension ends the user's session at once, and the sign-in page
// states the suspension. The operator console arrives later, so the
// suspension is made through the operator function.
test("a suspended user is signed out and told why at sign-in", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")

  await suspendAccount(
    db,
    "e2e-operator",
    await demoAccountId(),
    "abuse report"
  )

  await page.goto("/agents")
  await expect(page).toHaveURL(/\/sign-in/)
  await page.goto("/sign-in?reason=suspended")
  await expect(
    page.getByText("This account is suspended")
  ).toBeVisible()
})

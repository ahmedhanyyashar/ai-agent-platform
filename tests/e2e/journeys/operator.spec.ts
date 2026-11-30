import { createOperatorSession } from "@/modules/operations"

import { db, demoAccountId } from "../support/stack"
import { expect, test } from "../support/test"

// SL-28: an operator looks an account up, suspends it with a reason, sees
// the action in the audit trail and pauses sign-ups with the support count.
// No identity provider exists in the stack, so the operator session is made
// through the module and carried in the cookie.
test("an operator suspends an account and pauses sign-ups", async ({
  browser,
  page,
}) => {
  await page.goto("/operator")
  await expect(page).toHaveURL(/\/operator\/sign-in/)

  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  const accountId = await demoAccountId()

  const context = await browser.newContext({
    baseURL: "http://localhost:3000",
  })
  await context.addCookies([
    {
      name: "operator_session",
      value: await createOperatorSession(
        db,
        "e2e:operator"
      ),
      url: "http://localhost:3000",
    },
  ])
  const operator = await context.newPage()
  await operator.goto(`/operator?q=${accountId}`)
  const section = operator.getByRole("region", {
    name: `Account ${accountId}`,
  })
  await expect(
    section.getByText("Not suspended")
  ).toBeVisible()
  await section.getByLabel("Reason").fill("abuse report")
  await section
    .getByRole("button", { name: "Suspend account" })
    .click()
  await expect(
    section.getByText(/Suspended since/)
  ).toBeVisible()
  await expect(
    operator.getByRole("row", {
      name: /e2e:operator.*suspend.*abuse report/,
    })
  ).toBeVisible()

  await page.goto("/agents")
  await expect(page).toHaveURL(/\/sign-in/)

  await operator.getByLabel("Open items").fill("21")
  await operator
    .getByRole("button", { name: "Record count" })
    .click()
  await expect(
    operator.getByText(/Open support items: 21/)
  ).toBeVisible()
  await page.goto("/sign-in")
  await expect(
    page.getByText("Sign-ups are paused")
  ).toBeVisible()
  await operator.getByLabel("Open items").fill("0")
  await operator
    .getByRole("button", { name: "Record count" })
    .click()
  await expect(
    operator.getByText(/Open support items: 0/)
  ).toBeVisible()
  await context.close()
})

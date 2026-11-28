import { expect, test } from "../support/test"

// SL-10: starting a creation from a template reaches the creation service.
// The development stack has no reasoning service, so the journey checks the
// plain answer the visitor gets and that nothing was created.
test("a template without a reasoning service says so and creates nothing", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await page.goto("/agents/new")
  await page
    .getByRole("button", { name: "Inbox digest" })
    .click()
  await expect(page.getByRole("alert")).toBeVisible()
  await page.goto("/agents")
  await expect(page.getByText("Inbox digest")).toHaveCount(
    0
  )
})

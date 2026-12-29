import { expect, test } from "../support/test"

// A template fills the prompt; continuing reaches the creation service.
// The development stack has no reasoning service, so the journey checks the
// plain answer the visitor gets and that nothing was created.
test("a template without a reasoning service says so and creates nothing", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
  await page.goto("/agents/new")
  await page
    .getByRole("button", { name: "Inbox summary" })
    .click()
  await expect(page.locator("#prompt")).not.toHaveValue("")
  // the page alerts, not the route announcer the dev server adds
  const alert = page.getByRole("main").getByRole("alert")
  await expect(alert).toHaveCount(0)
  await page
    .getByRole("button", { name: "Continue" })
    .click()
  await expect(alert).toBeVisible()
  await page.goto("/agents")
  // the sample workspace has "Morning inbox digest"; no agent is named
  // after the template
  await expect(
    page.getByText("Inbox summary", { exact: true })
  ).toHaveCount(0)
})

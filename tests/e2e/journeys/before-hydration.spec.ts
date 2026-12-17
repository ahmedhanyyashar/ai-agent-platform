import { expect, test } from "../support/test"

// With the scripts of the page blocked it never hydrates, which is the state
// of a page that is still loading. A form that handles its submit in script
// must not submit natively then: that reloads the page and drops the input.
test.beforeEach(async ({ page }) => {
  await page.route("**/_next/static/**/*.js", (route) =>
    route.abort()
  )
  // the demo sign-in is a native form post, so it works without scripts
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page).toHaveURL("/")
})

test("the creation form keeps the input when it is submitted before hydration", async ({
  page,
}) => {
  await page.goto("/agents/new")
  const prompt = page.getByLabel(
    "What should the agent do?"
  )
  await prompt.fill("Summarise my open issues")
  const url = page.url()
  const submit = page.getByRole("button", {
    name: "Continue",
  })
  await expect(submit).toBeDisabled()
  await submit.click({ force: true })
  expect(page.url()).toBe(url)
  await expect(prompt).toHaveValue(
    "Summarise my open issues"
  )
})

test("the timezone form does not submit before hydration", async ({
  page,
}) => {
  await page.goto("/account")
  await expect(
    page.getByRole("button", { name: "Change timezone" })
  ).toBeDisabled()
})

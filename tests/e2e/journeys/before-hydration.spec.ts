import type { Page, Route } from "@playwright/test"

import { demoAccountId, seedAgent } from "../support/stack"
import { expect, test } from "../support/test"

const scripts = "**/_next/static/**/*.js"
const block = (route: Route) => route.abort()

// Holds the scripts of the next page load, which leaves the page as it is
// while it is still loading; the returned function lets them through, so
// the page hydrates over what was typed meanwhile.
async function holdScripts(page: Page) {
  await page.unroute(scripts, block)
  const held: Route[] = []
  let released = false
  await page.route(scripts, (route) => {
    if (released) return route.continue()
    held.push(route)
  })
  return async () => {
    released = true
    await Promise.all(held.map((route) => route.continue()))
  }
}

// With the scripts of the page blocked it never hydrates, which is the state
// of a page that is still loading. A form that handles its submit in script
// must not submit natively then: that reloads the page and drops the input.
test.beforeEach(async ({ page }) => {
  await page.route(scripts, block)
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

test("the creation form keeps a value typed before hydration", async ({
  page,
}) => {
  const release = await holdScripts(page)
  await page.goto("/agents/new", { waitUntil: "commit" })
  const prompt = page.getByLabel(
    "What should the agent do?"
  )
  await prompt.fill("Summarise my open issues")
  await release()
  await expect(
    page.getByRole("button", { name: "Continue" })
  ).toBeEnabled()
  await expect(prompt).toHaveValue(
    "Summarise my open issues"
  )
})

test("the edit form keeps a value typed before hydration", async ({
  page,
}) => {
  const agentId = await seedAgent(
    await demoAccountId(),
    "Inbox digest"
  )
  const release = await holdScripts(page)
  await page.goto(`/agents/${agentId}?tab=setup`, {
    waitUntil: "commit",
  })
  const name = page.getByLabel("Name")
  await name.fill("Morning digest")
  await release()
  await expect(
    page.getByRole("button", { name: "Save changes" })
  ).toBeEnabled()
  await expect(name).toHaveValue("Morning digest")
})

test("the chat input keeps a value typed before hydration", async ({
  page,
}) => {
  const agentId = await seedAgent(
    await demoAccountId(),
    "Inbox digest"
  )
  const release = await holdScripts(page)
  await page.goto(`/agents/${agentId}?tab=chat`, {
    waitUntil: "commit",
  })
  const message = page.getByRole("textbox", {
    name: "Message",
  })
  await message.fill("What came in today?")
  await release()
  await expect(
    page.getByRole("button", { name: "Send" })
  ).toBeEnabled()
  await expect(message).toHaveValue("What came in today?")
})

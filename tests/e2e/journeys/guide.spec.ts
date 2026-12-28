import { violations } from "../support/axe"
import { expect, test } from "../support/test"

test("a visitor reads the guide from the sign-in page without signing in", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page.getByRole("link", { name: "Help" }).click()
  await expect(page).toHaveURL("/guide")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Getting started",
    })
  ).toBeVisible()
  expect(await violations(page)).toEqual([])
  await page
    .getByRole("article")
    .getByRole("link", { name: "Create an agent" })
    .first()
    .click()
  await expect(page).toHaveURL("/guide/create-an-agent")
  expect(await violations(page)).toEqual([])
})

test("the guide is searchable, and readable dark and narrow", async ({
  page,
}) => {
  await page.goto("/guide/apps")
  const search = page.getByRole("dialog")
  // the shortcut works once the page has hydrated
  await expect(async () => {
    await page.keyboard.press("Control+k")
    await expect(search).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await search.getByRole("combobox").fill("timezone")
  await expect(
    search.getByText("Your account and limits").first()
  ).toBeVisible()
  await page.keyboard.press("Escape")

  await page.setViewportSize({ width: 360, height: 740 })
  await page.emulateMedia({ colorScheme: "dark" })
  await page.reload()
  await expect(
    page.getByRole("heading", { level: 1 })
  ).toBeVisible()
  expect(await violations(page)).toEqual([])
})

test("Help in the account menu opens the guide", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  const help = page.getByRole("menuitem", { name: "Help" })
  await expect(async () => {
    await page
      .getByRole("button", { name: /Account/ })
      .click()
    await expect(help).toBeVisible({ timeout: 1_000 })
  }).toPass()
  await help.click()
  await expect(page).toHaveURL("/guide")
  await page
    .getByRole("link", { name: "Open the app" })
    .first()
    .click()
  await expect(page).toHaveURL("/")
})

test("the code tour shows the source of the step being read", async ({
  page,
}) => {
  await page.goto("/guide/code-tour")
  const code = page
    .getByRole("figure")
    .filter({ visible: true })
  await expect(code).toContainText("run-starter.tsx")
  // a click works once the page has hydrated
  await expect(async () => {
    await page
      .getByRole("button", {
        name: "4. The run and its job",
      })
      .click()
    await expect(code).toContainText("enqueueRun", {
      timeout: 1_000,
    })
  }).toPass()
  await page
    .getByRole("button", { name: "10. The page follows" })
    .scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 2_000)
  await expect(code).toContainText("streams.ts")
  expect(await violations(page)).toEqual([])

  await page.emulateMedia({ colorScheme: "dark" })
  await page.reload()
  await expect(code).toBeVisible()
  expect(await violations(page)).toEqual([])

  // a jump to the end lands on the last step, on a short and a tall window
  for (const height of [700, 1100]) {
    await page.setViewportSize({ width: 1280, height })
    await page.reload()
    await expect(async () => {
      await page.keyboard.press("Home")
      await page.keyboard.press("End")
      await expect(code).toContainText("streams.ts", {
        timeout: 1_000,
      })
    }).toPass()
  }

  await page.setViewportSize({ width: 360, height: 740 })
  await page.reload()
  await expect(code).toHaveCount(10)
  // nothing is cut off at the right edge
  for (const figure of await code.all()) {
    const box = (await figure.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(360)
  }
  expect(await violations(page)).toEqual([])
})

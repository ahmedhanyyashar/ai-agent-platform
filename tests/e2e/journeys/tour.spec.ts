import { violations } from "../support/axe"
import {
  demoAccountId,
  emptyWorkspace,
} from "../support/stack"
import { expect, test } from "../support/test"

const card = ".driver-popover.app-tour"

test.beforeEach(async ({ page }) => {
  await page.goto("/sign-in")
  await page
    .getByRole("button", { name: "Try the demo" })
    .click()
  await expect(page.getByText("New here?")).toBeVisible()
})

test("walks the five steps across the app", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Take the tour" })
    .click()
  const steps = [
    ["Your results", /\/$/],
    ["Describe a chore", /\/agents\/new$/],
    ["Run it", /\/agents\/[0-9a-f-]{36}$/],
    ["See what it did", /\/runs\/[0-9a-f-]{36}$/],
    ["Connect apps", /\/apps$/],
  ] as const
  for (const [index, [title, url]] of steps.entries()) {
    const dialog = page.getByRole("dialog", { name: title })
    await expect(dialog).toContainText(`${index + 1} of 5`)
    await expect(page).toHaveURL(url)
    await expect(
      page.locator(".driver-active-element")
    ).toBeVisible()
    if (index === 0) {
      // audit the settled card, not a frame of its fade
      await expect(
        page.locator(".driver-active-element")
      ).not.toHaveAttribute("aria-expanded")
      await page
        .locator(card)
        .evaluate((element) =>
          Promise.all(
            element
              .getAnimations({ subtree: true })
              .map((animation) => animation.finished)
          )
        )
      expect(await violations(page)).toEqual([])
    }
    const last = index === steps.length - 1
    await dialog
      .getByRole("button", { name: last ? "Done" : "Next" })
      .click()
  }
  await expect(page.locator(card)).toHaveCount(0)
})

test("goes back, closes on Escape and replays from the account menu", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Take the tour" })
    .click()
  await page
    .locator(card)
    .getByRole("button", { name: "Next" })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Describe a chore" })
  ).toBeVisible()
  await page
    .locator(card)
    .getByRole("button", { name: "Back" })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Your results" })
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator(card)).toHaveCount(0)
  await expect(page.getByText("New here?")).toHaveCount(0)

  await page
    .getByTitle("Account")
    .filter({ visible: true })
    .click()
  await page
    .getByRole("menuitem", { name: "Take the tour" })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Your results" })
  ).toBeVisible()
})

test("ends when the visitor navigates back", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Take the tour" })
    .click()
  await page
    .locator(card)
    .getByRole("button", { name: "Next" })
    .click()
  await expect(page).toHaveURL(/\/agents\/new$/)
  await page.goBack()
  await expect(page.locator(card)).toHaveCount(0)
})

test("leaves a keyboard user on the page heading", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Take the tour" })
    .focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", {
    name: "Your results",
  })
  await expect(
    dialog.getByRole("button", { name: "Next" })
  ).toBeFocused()
  // the arrow keys act once the highlight has settled
  await expect(
    page.locator(".driver-active-element")
  ).not.toHaveAttribute("aria-expanded")
  await page.keyboard.press("ArrowRight")
  await expect(
    page.getByRole("dialog", { name: "Describe a chore" })
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(
    page.getByRole("heading", { level: 1 })
  ).toBeFocused()
})

test("is accessible in the dark, narrow and without motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "reduce",
  })
  await page.reload()
  await page
    .getByRole("button", { name: "Take the tour" })
    .click()
  const dialog = page.getByRole("dialog", {
    name: "Your results",
  })
  await expect(dialog).toBeVisible()
  await expect(
    page.locator(".driver-active-element")
  ).not.toHaveAttribute("aria-expanded")
  await expect(
    page.locator("body.driver-fade")
  ).toHaveCount(0)
  expect(await violations(page)).toEqual([])
})

test("every empty screen offers a next step", async ({
  page,
}) => {
  await emptyWorkspace(await demoAccountId())
  for (const [url, action] of [
    ["/", "Create agent"],
    ["/agents", "Create agent"],
    ["/runs", "Run an agent"],
    ["/runs?status=failed", "Show all runs"],
    ["/notifications", "See all runs"],
  ] as const) {
    await page.goto(url)
    await expect(
      page
        .getByRole("main")
        .getByRole("link", { name: action })
    ).toBeVisible()
    expect(await violations(page)).toEqual([])
  }
  await page.goto("/")
  await page
    .getByRole("button", { name: "Take the tour" })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Describe a chore" })
  ).toContainText("1 of 2")
})

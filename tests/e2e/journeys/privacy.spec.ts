import { expect, test } from "../support/test"

// SL-50, FR-93: a signed-out visitor reaches the privacy notice and terms
// from the sign-in page, and reads the sample-data, free-tier, retention and
// deletion statements.
test("a visitor reads the privacy notice and terms without signing in", async ({
  page,
}) => {
  await page.goto("/sign-in")
  await page
    .getByRole("link", { name: "Privacy and terms" })
    .click()
  await expect(page).toHaveURL("/privacy")
  await expect(
    page.getByRole("heading", { name: "Privacy notice" })
  ).toBeVisible()
  await expect(
    page.getByText("sample data only")
  ).toBeVisible()
  await expect(
    page.getByText("free tier").first()
  ).toBeVisible()
  await expect(
    page.getByRole("heading", {
      name: "Retention and deletion",
    })
  ).toBeVisible()
  await expect(
    page.getByRole("heading", {
      name: "Terms",
      exact: true,
    })
  ).toBeVisible()
  await page
    .getByRole("link", { name: "Back to sign-in" })
    .click()
  await expect(page).toHaveURL(/\/sign-in/)
})
